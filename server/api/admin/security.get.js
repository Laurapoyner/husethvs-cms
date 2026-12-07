
import { getDatabase } from '../../utils/mongodb.js'
import { requireAdmin } from '../../utils/requireAdmin.js'

const RETENTION_DAYS = 30

export default defineEventHandler(async event => {
    // Kun administrator må se loginhistorikken.
    await requireAdmin(event)

    setResponseHeader(
        event,
        'Cache-Control',
        'no-store'
    )

    const db = await getDatabase()
    const collection = db.collection('loginEvents')

    const since7Days = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000
    )

    const since30Days = new Date(
        Date.now() -
        RETENTION_DAYS * 24 * 60 * 60 * 1000
    )

    // Fælles opdeling til ældre logs,
    // som ikke havde et korrekt interval.
    const quarterHour = {
        $dateTrunc: {
            date: '$createdAt',
            unit: 'minute',
            binSize: 15
        }
    }

    const [
        groups,
        failedLast7Days,
        successfulLast7Days
    ] = await Promise.all([
        collection.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: since30Days
                    }
                }
            },

            {
                $sort: {
                    createdAt: -1
                }
            },

            // Godkendte login skal vises separat.
            // Mislykkede login grupperes efter IP.
            {
                $set: {
                    groupWindow: {
                        $cond: [
                            {
                                $eq: [
                                    '$result',
                                    'success'
                                ]
                            },

                            '$_id',

                            {
                                $cond: [
                                    // Gamle logs uden IP:
                                    // gruppér efter kvarter.
                                    {
                                        $eq: [
                                            {
                                                $ifNull: [
                                                    '$ip',
                                                    null
                                                ]
                                            },
                                            null
                                        ]
                                    },

                                    quarterHour,

                                    // Nye logs med IP:
                                    // brug faktisk rate-limit-vindue.
                                    {
                                        $ifNull: [
                                            '$windowStartedAt',
                                            quarterHour
                                        ]
                                    }
                                ]
                            }
                        ]
                    },

                    groupKind: {
                        $cond: [
                            {
                                $eq: [
                                    '$result',
                                    'success'
                                ]
                            },
                            'success',
                            'attempts'
                        ]
                    }
                }
            },

            // Først samles forsøg pr. e-mail.
            {
                $group: {
                    _id: {
                        ip: '$ip',
                        window: '$groupWindow',
                        kind: '$groupKind',
                        email: {
                            $ifNull: [
                                '$emailMasked',
                                null
                            ]
                        }
                    },

                    ip: { $first: '$ip' },
                    country: { $first: '$country' },

                    firstAt: {
                        $min: '$createdAt'
                    },

                    lastAt: {
                        $max: '$createdAt'
                    },

                    attempts: {
                        $sum: 1
                    },

                    failures: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        '$result',
                                        'failed'
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    successes: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        '$result',
                                        'success'
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    reachedLimit: {
                        $max: {
                            $cond: [
                                {
                                    $eq: [
                                        '$blocked',
                                        true
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },

            // Derefter samles alle e-mails
            // under den samme IP og periode.
            {
                $group: {
                    _id: {
                        ip: '$_id.ip',
                        window: '$_id.window',
                        kind: '$_id.kind'
                    },

                    ip: { $first: '$ip' },
                    country: { $first: '$country' },

                    firstAt: {
                        $min: '$firstAt'
                    },

                    lastAt: {
                        $max: '$lastAt'
                    },

                    attempts: {
                        $sum: '$attempts'
                    },

                    failures: {
                        $sum: '$failures'
                    },

                    successes: {
                        $sum: '$successes'
                    },

                    reachedLimit: {
                        $max: '$reachedLimit'
                    },

                    emails: {
                        $push: {
                            email: '$_id.email',
                            attempts: '$attempts'
                        }
                    }
                }
            },

            {
                $sort: {
                    lastAt: -1
                }
            },

            {
                $limit: 50
            }
        ]).toArray(),

        collection.countDocuments({
            result: 'failed',
            createdAt: {
                $gte: since7Days
            }
        }),

        collection.countDocuments({
            result: 'success',
            createdAt: {
                $gte: since7Days
            }
        })
    ])

    return {
        retentionDays: RETENTION_DAYS,

        summary: {
            failedLast7Days,
            successfulLast7Days
        },

        groups: groups.map((group, index) => ({
            id: `login-group-${index}`,

            ip: group.ip ?? null,
            country: group.country ?? null,

            firstAt: group.firstAt,
            lastAt: group.lastAt,

            attempts: group.attempts,
            failures: group.failures,
            successes: group.successes,

            status:
                group.successes > 0
                    ? 'success'
                    : group.reachedLimit > 0
                        ? 'blocked'
                        : 'failed',

            emails: (group.emails ?? [])
                .map(item => ({
                    label:
                        item.email ||
                        'Ikke registreret',

                    attempts: item.attempts
                }))
                .sort(
                    (a, b) =>
                        b.attempts - a.attempts
                )
        }))
    }
})

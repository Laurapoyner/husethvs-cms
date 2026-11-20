
import { randomBytes, scryptSync } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import readline from 'node:readline'

// Opretter forbindelse til terminalen
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
})

rl.question('Indtast adgangskode: ', (password) => {

    if (!password) {
        console.log('Adgangskoden må ikke være tom')
        rl.close()
        return
    }

    // Genererer salt og hasher adgangskoden
    const salt = randomBytes(16).toString('hex')
    const hash = scryptSync(password, salt, 64).toString('hex')

    // Samler værdien til vores .env-fil
    const passwordHash = salt + ':' + hash

    // Kopierer værdien til Windows-udklipsholderen
    const result = spawnSync('clip.exe', [], {
        input: passwordHash,
        encoding: 'utf8'
    })

    if (result.error || result.status !== 0) {
        console.log('Kunne ikke kopiere hashen automatisk')
    } else {
        console.log('Hash kopieret til udklipsholderen!')
    }

    rl.close()
})

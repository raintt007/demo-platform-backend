import bcrypt from 'bcryptjs';

async function main() {
    const password = '123456'
    const hash = await bcrypt.hash(password, 10)
    console.log(hash) // $2b$10$9NdcpUHtB0MtBaEtZNouWe/lnUv1pzXDvMhu0duWN0bIfkLTmn7.u
}

main().then(() => {})
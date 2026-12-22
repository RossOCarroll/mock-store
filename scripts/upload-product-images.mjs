// One-time move of the photos in public/images/products/ to Supabase storage.
// Usage: npm run images:upload   (asks for an admin's email and password)
// Safe to run again: only products that still point at a local photo are changed.
import { readFile } from 'node:fs/promises'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { createClient } from '@supabase/supabase-js'

const BUCKET = 'product-images'

let isMuted = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!isMuted) process.stdout.write(chunk)
    done()
  },
})
const prompt = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY })

const email = await prompt.question('Admin email: ')
process.stdout.write('Password (hidden): ')
isMuted = true
const password = await prompt.question('')
isMuted = false
prompt.close()
console.log()

function check({ data, error }, action) {
  if (error) {
    console.error(`Could not ${action}: ${error.message}`)
    process.exit(1)
  }
  return data
}

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const { user } = check(await supabase.auth.signInWithPassword({ email, password }), 'log in')
if (!check(await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle(), 'check admin access')) {
  console.error('That account is not an admin.')
  process.exit(1)
}

const products = check(await supabase.from('products').select('id, name, image').like('image', '/images/products/%'), 'load products')
for (const { id, name, image } of products) {
  const file = await readFile(new URL(`../public${image}`, import.meta.url))
  const path = image.split('/').pop()
  check(
    await supabase.storage.from(BUCKET).upload(path, file, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: true }),
    `upload ${path}`,
  )
  check(await supabase.from('products').update({ image: path }).eq('id', id).select('id').single(), `update ${name}`)
  console.log(`Moved ${name}`)
}
console.log(products.length ? `Done: ${products.length} photos moved.` : 'Nothing to do: no products use local photos.')

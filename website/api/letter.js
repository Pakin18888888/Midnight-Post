import handler from './post.js'
export default async function legacy(req, res) {
  req.body = { name: req.body?.name, token: req.body?.token, op: 'open' }
  const end = res.end.bind(res)
  res.end = (value) => end(JSON.stringify(JSON.parse(value).letter || null))
  return handler(req, res)
}

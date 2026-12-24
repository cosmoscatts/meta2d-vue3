import { createServer } from 'node:http'

// 本地调试专用，数据为虚构值。
const server = createServer((request, response) => {
  const value = Math.round(60 + 35 * Math.sin(Date.now() / 3000))
  const rows = [{ id: 'P102.STATUS', value: 1 }, { id: 'LT101', value }, { id: 'FT102', value: value + 3.12 }, { id: 'XV103', value: Number(value >= 40) }, { id: 'LT104', value: 110 - value }]
  response.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(request.url === '/mapped'
    ? { data: { rows: rows.map(row => ({ tag: row.id, reading: { v: row.value } })) } }
    : rows))
})
server.listen(9797, '127.0.0.1')

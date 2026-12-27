// Runs inside the isolated Python Judge0 runtime, never against application D1.
export const sqlHarness = `import json, sqlite3, sys
payload = json.load(sys.stdin)
db = sqlite3.connect(':memory:')
try:
    db.executescript(payload['setup'])
    db.execute('PRAGMA query_only = ON')
    allowed = {sqlite3.SQLITE_SELECT, sqlite3.SQLITE_READ, sqlite3.SQLITE_FUNCTION, sqlite3.SQLITE_RECURSIVE}
    db.set_authorizer(lambda action, a, b, database, trigger: sqlite3.SQLITE_OK if action in allowed else sqlite3.SQLITE_DENY)
    cursor = db.execute(payload['query'])
    if cursor.description is None:
        raise ValueError('Bài tập yêu cầu một truy vấn SELECT.')
    rows = cursor.fetchmany(1001)
    if len(rows) > 1000:
        raise ValueError('Kết quả vượt giới hạn 1000 hàng.')
    print(json.dumps(rows, ensure_ascii=False, separators=(',', ':')))
finally:
    db.close()
`;

export function sqlSubmission(query: string, setup: string) {
  return { languageId: 71, sourceCode: sqlHarness, stdin: JSON.stringify({ query, setup }) };
}

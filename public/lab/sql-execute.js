importScripts('/lab/sql-wasm.js');

onmessage = async ({ data }) => {
  try {
    const SQL = await initSqlJs({ locateFile: () => '/lab/sql-wasm.wasm' });
    const rows = [];
    for (const test of data.tests) {
      const db = new SQL.Database();
      try {
        db.run(test.input);
        const output = db.exec(data.code);
        const actual = JSON.stringify(output.flatMap((table) => table.values));
        rows.push({ pass: actual === test.expected, actual });
      } finally {
        db.close();
      }
    }
    postMessage({ rows, output: rows[0]?.actual ?? '' });
  } catch (error) {
    postMessage({ rows: [], output: '', error: error instanceof Error ? error.message : String(error) });
  }
};

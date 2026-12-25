/* The parent runs this script in a fresh offline worker for each execution. */
const append = (current, text) => (current + text).slice(0, 5000);
const limit = 2600;
const startExecution = async ({ language, code, tests, fn }) => {
  let output = "";
  const println = (...values) => {
    const line = values.map((value) => {
      if (typeof value === "string") return value;
      try { return JSON.stringify(value) ?? String(value); }
      catch { return String(value); }
    }).join(" ");
    output = append(output, line + "\n");
  };

  try {
    let values;
    if (language === "python") {
      Sk.configure({
        output: (text) => { output = append(output, text); },
        read: (path) => {
          const content = Sk.builtinFiles.files[path];
          if (typeof content !== "string") throw new Error("Không tìm thấy mô-đun " + path);
          return content;
        },
        inputfun: () => { throw new Error("Phòng thực hành chưa hỗ trợ input()."); },
        __future__: Sk.python3,
        execLimit: limit,
        yieldLimit: 100,
      });
      const suffix = tests.length
        ? "\n\n__codebuoc_results = [" + tests.map((test) => fn + "(" + test.args.map((a) => JSON.stringify(a)).join(", ") + ")").join(", ") + "]"
        : "";
      const pythonModule = await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody("<stdin>", false, code + suffix, true));
      values = tests.length ? Sk.ffi.remapToJs(pythonModule.$d.__codebuoc_results) : [];
    } else {
      const getFunction = tests.length ? "\nreturn typeof " + fn + ' === "function" ? ' + fn + " : undefined;" : "";
      const run = new Function("console", '"use strict";\n' + code + getFunction);
      const method = run({ log: println, info: println, warn: println, error: println });
      if (tests.length && !method) throw new Error("Không tìm thấy hàm " + fn + ".");
      values = tests.map((test) => method(...structuredClone(test.args)));
    }

    const rows = tests.map((test, index) => {
      const actual = values[index];
      let display;
      try { display = JSON.stringify(actual) ?? String(actual); }
      catch { display = String(actual); }
      const expected = test.expected;
      return { pass: actual === expected, actual: display.slice(0, 240) };
    });
    return { output, rows };
  } catch (error) {
    const message = String(error).slice(0, 700);
    let line = error?.traceback?.find((entry) => entry.filename === "<stdin>.py")?.lineno;
    if (!line && language === "javascript") {
      const stackLine = String(error?.stack).match(/<anonymous>:(\d+):/);
      if (stackLine) line = Math.max(1, Number(stackLine[1]) - 3);
    }
    return { output, rows: [], error: message, line };
  }
};

self.addEventListener("message", async (event) => {
  const channel = event.ports[0];
  if (!channel) return;
  const reply = channel.postMessage.bind(channel);
  reply(await startExecution(event.data));
}, { once: true });

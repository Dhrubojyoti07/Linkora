const path = require('path');
const { spawn } = require('child_process');

// In production (e.g. Render when Start Command is `npm run dev`),
// run the production server directly without requiring devDependencies like nodemon.
if (process.env.NODE_ENV === 'production') {
  require('./server');
} else {
  let nodemonBin;
  try {
    const nodemonPkgDir = path.dirname(require.resolve('nodemon/package.json'));
    nodemonBin = path.join(nodemonPkgDir, 'bin', 'nodemon.js');
  } catch {
    nodemonBin = null;
  }

  if (!nodemonBin) {
    require('./server');
  } else {
    const child = spawn(process.execPath, [nodemonBin, path.join(__dirname, 'server.js')], {
      stdio: 'inherit',
      env: process.env,
    });

    const forwardSignal = (signal) => {
      if (!child.killed) {
        child.kill(signal);
      }
    };

    process.on('SIGINT', () => forwardSignal('SIGINT'));
    process.on('SIGTERM', () => forwardSignal('SIGTERM'));

    child.on('exit', (code) => {
      process.exit(code ?? 0);
    });
  }
}

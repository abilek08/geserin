module.exports = {
  apps: [
    {
      name: "pos-backend",
      cwd: "/mnt/ssd/Projects/b",
      script: "src/server.ts",
      interpreter: "node",
      node_args: "--experimental-strip-types",
      env: {
        NODE_ENV: "production",
        PORT: 1234,
      },
      restart_delay: 2000,
      max_restarts: 10,
    },
    {
      name: "pos-frontend",
      cwd: "/mnt/ssd/Projects/b/frontend",
      script: "node_modules/next/dist/bin/next",
      interpreter: "node",
      args: "start --port 3000",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      restart_delay: 2000,
      max_restarts: 10,
    },
  ],
};

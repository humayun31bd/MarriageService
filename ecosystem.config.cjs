module.exports = {
  apps: [
    {
      name: "marriage-service",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3040 -H 127.0.0.1",
      exec_mode: "fork",
      max_memory_restart: "768M",
      env: { NODE_ENV: "production", PORT: 3040 },
    },
  ],
};

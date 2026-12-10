const path = require("path")
const {createJiti} = require("jiti")
const root = path.resolve(__dirname, "..")
const jiti = createJiti(path.join(root, "scripts", "test-archives.ts"), {
    alias: {
        "~": root,
        "~/*": root + "/*",
    },
})
jiti(path.join(root, "scripts", "test-archives.ts"))

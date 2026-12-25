import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const warn = vi.hoisted(() => vi.fn())

// esbuild throws on import under jsdom
vi.mock("esbuild", () => ({ build: vi.fn() }))

vi.mock("@clack/prompts", () => ({
  log: { info: vi.fn(), error: vi.fn(), warn },
  outro: vi.fn(),
  spinner: () => ({ start: vi.fn(), stop: vi.fn(), message: vi.fn() }),
}))

vi.mock("../src/utils/fetch", () => {
  const compositions = [
    { id: "close-button", fileDependencies: [] },
    { id: "dialog", fileDependencies: ["compositions/ui/close-button"] },
  ].map((item) => ({ ...item, file: `${item.id}.tsx`, npmDependencies: [] }))

  return {
    fetchCompositions: async () => compositions,
    fetchComposition: async (id: string) => ({
      id,
      file: { name: `${id}.tsx`, content: `export const id = "${id}"\n` },
    }),
  }
})

describe("snippet add", () => {
  let outdir: string

  const path = (file: string) => join(outdir, file)
  const read = (file: string) => readFileSync(path(file), "utf-8")

  const add = async (...args: string[]) => {
    const { SnippetCommand } = await import("../src/commands/snippet")
    const command = SnippetCommand.commands.find((cmd) => cmd.name() === "add")!
    await command.parseAsync([...args, "--outdir", outdir], { from: "user" })
  }

  beforeEach(() => {
    vi.resetModules()
    warn.mockClear()
    outdir = mkdtempSync(join(tmpdir(), "chakra-cli-snippet-test-"))
  })

  afterEach(() => {
    rmSync(outdir, { recursive: true, force: true })
  })

  it("writes the snippet and the files it depends on", async () => {
    await add("dialog", "--tsx")

    expect(read("dialog.tsx")).toContain("dialog")
    expect(read("close-button.tsx")).toContain("close-button")
    expect(warn).not.toHaveBeenCalled()
  })

  it("keeps an existing file dependency", async () => {
    writeFileSync(path("close-button.tsx"), "// edited")

    await add("dialog", "--tsx")

    expect(read("close-button.tsx")).toBe("// edited")
    expect(existsSync(path("dialog.tsx"))).toBe(true)
    expect(warn.mock.lastCall?.[0]).toContain("Skipping 1 file(s)")
  })

  it("keeps an existing file dependency in a JavaScript project", async () => {
    writeFileSync(path("close-button.jsx"), "// edited")

    await add("dialog")

    expect(read("close-button.jsx")).toBe("// edited")
    expect(existsSync(path("dialog.jsx"))).toBe(true)
  })

  it("counts a skipped file once when it is also selected", async () => {
    writeFileSync(path("close-button.tsx"), "// edited")

    await add("dialog", "close-button", "--tsx")

    expect(read("close-button.tsx")).toBe("// edited")
    expect(warn.mock.lastCall?.[0]).toContain("Skipping 1 file(s)")
  })

  it("overwrites an existing file dependency with --force", async () => {
    writeFileSync(path("close-button.tsx"), "// edited")

    await add("dialog", "--tsx", "--force")

    expect(read("close-button.tsx")).toContain("close-button")
  })
})

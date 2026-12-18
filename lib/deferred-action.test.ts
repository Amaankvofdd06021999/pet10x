import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { deferAction, UNDO_WINDOW_MS } from "./deferred-action"

/**
 * A permanent action (a delete, an approval) hides its row at once and only
 * writes after the undo window, so Undo never has to re-create anything.
 */
describe("deferAction", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const setup = (result: { error: string | null } = { error: null }) => {
    const calls: string[] = []
    const onError = vi.fn()
    const handle = deferAction({
      hide: () => calls.push("hide"),
      restore: () => calls.push("restore"),
      commit: async () => {
        calls.push("commit")
        return result
      },
      onError,
    })
    return { calls, onError, handle }
  }

  it("hides at once and commits after the window", async () => {
    const { calls } = setup()
    expect(calls).toEqual(["hide"])
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS - 1)
    expect(calls).toEqual(["hide"])
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toEqual(["hide", "commit"])
  })

  it("the window is five seconds", () => {
    expect(UNDO_WINDOW_MS).toBe(5000)
  })

  it("undo restores and never commits", async () => {
    const { calls, handle } = setup()
    handle.undo()
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS * 2)
    expect(calls).toEqual(["hide", "restore"])
  })

  it("a refused write puts the row back and reports why", async () => {
    const { calls, onError } = setup({ error: "Not allowed" })
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS)
    expect(calls).toEqual(["hide", "commit", "restore"])
    expect(onError).toHaveBeenCalledWith("Not allowed")
  })

  it("a thrown write is treated as refused", async () => {
    const onError = vi.fn()
    const restore = vi.fn()
    deferAction({
      hide: () => {},
      restore,
      commit: async () => {
        throw new Error("offline")
      },
      onError,
    })
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS)
    expect(restore).toHaveBeenCalledOnce()
    expect(onError).toHaveBeenCalledWith("offline")
  })

  it("flush commits now, once", async () => {
    const { calls, handle } = setup()
    await handle.flush()
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS * 2)
    expect(calls).toEqual(["hide", "commit"])
  })

  it("undo after the commit has started does nothing", async () => {
    const { calls, handle } = setup()
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS)
    handle.undo()
    expect(calls).toEqual(["hide", "commit"])
  })
})

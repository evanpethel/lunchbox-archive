import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import Cart from "./Cart"
import { sampleListings } from "../test/helpers"

const [superman, starWars] = sampleListings

function setup(props = {}) {
  const onRemove = vi.fn()
  const onCheckout = vi.fn().mockResolvedValue({ purchased: 2, failed: [] })
  render(<Cart items={[superman, starWars]} onRemove={onRemove} onCheckout={onCheckout} {...props} />)
  return { onRemove, onCheckout, user: userEvent.setup() }
}

describe("Cart", () => {
  it("lists each item with its price and the total", () => {
    setup()
    expect(screen.getByText("Superman Lunchbox")).toBeInTheDocument()
    expect(screen.getByText("Star Wars Tin")).toBeInTheDocument()
    expect(screen.getByText("Total: $125.00")).toBeInTheDocument()
  })

  it("shows an empty message and no checkout button when the cart is empty", () => {
    setup({ items: [] })
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Checkout" })).not.toBeInTheDocument()
  })

  it("calls onRemove with the listing id", async () => {
    const { onRemove, user } = setup()
    await user.click(screen.getAllByRole("button", { name: "Remove" })[0])
    expect(onRemove).toHaveBeenCalledWith("l1")
  })

  it("checks out and reports how many items were purchased", async () => {
    const { onCheckout, user } = setup()
    await user.click(screen.getByRole("button", { name: "Checkout" }))
    expect(onCheckout).toHaveBeenCalledTimes(1)
    expect(await screen.findByText("Purchased 2 items.")).toBeInTheDocument()
  })

  it("names the items that could not be purchased", async () => {
    const { user } = setup({ onCheckout: vi.fn().mockResolvedValue({ purchased: 1, failed: ["Star Wars Tin"] }) })
    await user.click(screen.getByRole("button", { name: "Checkout" }))
    expect(await screen.findByText("No longer available: Star Wars Tin.")).toBeInTheDocument()
  })
})

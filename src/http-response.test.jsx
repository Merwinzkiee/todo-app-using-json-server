import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import App from "./App";

describe("HTTP response handling", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("handles 201 Created by adding a todo", async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ([]), // Initial empty todos
      })
      .mockResolvedValueOnce({
        status: 201,
        ok: true,
        json: async () => ({
          id: 1,
          text: "Created via 201",
          completed: false,
        }),
      });

    render(<App />);
    
    // Wait for the component to finish loading
    const input = await screen.findByPlaceholderText("Add a new todo...");
    const button = screen.getByRole("button", { name: /add/i });
    
    const user = userEvent.setup();
    await user.type(input, "Created via 201");
    await user.click(button);

    // Verify the todo was added to the UI
    await waitFor(() => {
      expect(screen.getByText("Created via 201")).toBeInTheDocument();
    });
    
    // Verify fetch was called correctly
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenLastCalledWith(
      "http://localhost:3001/todos",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "Created via 201",
          completed: false,
        }),
      })
    );
  });

  it("handles 209 by showing a duplicate warning", async () => {
    // Mock the initial fetch
    global.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ([]),
      })
      // Mock the POST request that returns 209
      .mockResolvedValueOnce({
        status: 209,
        ok: true,
        json: async () => ({}),
      });

    // Spy on alert
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    render(<App />);
    
    const input = await screen.findByPlaceholderText("Add a new todo...");
    const button = screen.getByRole("button", { name: /add/i });
    
    const user = userEvent.setup();
    await user.type(input, "Duplicate todo");
    await user.click(button);

    // Verify alert was shown
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith("Todo already exists 🚫");
    });
    
    // Verify todo was NOT added to the list
    expect(screen.queryByText("Duplicate todo")).not.toBeInTheDocument();
    
    alertSpy.mockRestore();
  });

  it("does nothing on unexpected status codes", async () => {
    // Mock the initial fetch
    global.fetch = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ([]),
      })
      .mockResolvedValueOnce({
        status: 418,
        ok: false,
        json: async () => ({}),
      });

    render(<App />);
    
    const input = await screen.findByPlaceholderText("Add a new todo...");
    const button = screen.getByRole("button", { name: /add/i });
    
    const user = userEvent.setup();
    await user.type(input, "This should not be added");
    await user.click(button);

    // Wait a bit to ensure nothing happens
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Verify todo was NOT added to the list
    expect(screen.queryByText("This should not be added")).not.toBeInTheDocument();
    
    // Verify the empty state is still shown
    expect(screen.getByText("No todos yet. Add one above!")).toBeInTheDocument();
  });
});
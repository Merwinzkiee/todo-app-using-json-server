// App.test.jsx
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

// Mock fetch globally
global.fetch = vi.fn();

describe('App', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks();
  });

  describe('Initial Loading and Rendering', () => {
    it('should display loading state initially', () => {
      fetch.mockImplementation(() => new Promise(() => {})); // Never resolves
      render(<App />);
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('should fetch and display todos on mount', async () => {
      const mockTodos = [
        { id: 1, text: 'Test todo 1', completed: false },
        { id: 2, text: 'Test todo 2', completed: true },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Test todo 1')).toBeInTheDocument();
        expect(screen.getByText('Test todo 2')).toBeInTheDocument();
      });

      expect(fetch).toHaveBeenCalledWith('http://localhost:3001/todos');
    });

    it('should display empty state when no todos', async () => {
      fetch.mockResolvedValueOnce({
        json: async () => [],
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('No todos yet. Add one above!')).toBeInTheDocument();
      });
    });

    it('should handle fetch error gracefully', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      fetch.mockRejectedValueOnce(new Error('Network error'));

      render(<App />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });

      expect(consoleError).toHaveBeenCalledWith(
        'Error fetching todos:',
        expect.any(Error)
      );

      consoleError.mockRestore();
    });
  });

  // describe('Adding Todos', () => {
  //   it('should add a new todo', async () => {
  //     const user = userEvent.setup();
      
  //     // Initial fetch returns empty array
  //     fetch.mockResolvedValueOnce({
  //       json: async () => [],
  //     });

  //     render(<App />);

  //     // Wait for initial load
  //     await waitFor(() => {
  //       expect(screen.getByText('No todos yet. Add one above!')).toBeInTheDocument();
  //     });

  //     // Mock POST response
  //     const newTodo = { id: 1, text: 'New todo', completed: false };
  //     fetch.mockResolvedValueOnce({
  //       json: async () => newTodo,
  //     });

  //     const input = screen.getByPlaceholderText('Add a new todo...');
  //     const addButton = screen.getByText('Add');

  //     await user.type(input, 'New todo');
  //     await user.click(addButton);

  //     await waitFor(() => {
  //       expect(screen.getByText('New todo')).toBeInTheDocument();
  //     });

  //     expect(fetch).toHaveBeenCalledWith('http://localhost:3001/todos', {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json',
  //       },
  //       body: JSON.stringify({ text: 'New todo', completed: false }),
  //     });
  //   });

  //   it('should clear input after adding todo', async () => {
  //     const user = userEvent.setup();
      
  //     // Initial fetch
  //     fetch.mockResolvedValueOnce({
  //       json: async () => [],
  //     });

  //     render(<App />);

  //     await waitFor(() => {
  //       expect(screen.getByPlaceholderText('Add a new todo...')).toBeInTheDocument();
  //     });

  //     // Mock POST response
  //     fetch.mockResolvedValueOnce({
  //       json: async () => ({ id: 1, text: 'New todo', completed: false }),
  //     });

  //     const input = screen.getByPlaceholderText('Add a new todo...');
      
  //     await user.type(input, 'New todo');
  //     await user.click(screen.getByText('Add'));

  //     await waitFor(() => {
  //       expect(input).toHaveValue('');
  //     });
  //   });

  //   it('should not add empty todo', async () => {
  //     const user = userEvent.setup();
      
  //     fetch.mockResolvedValueOnce({
  //       json: async () => [],
  //     });

  //     render(<App />);

  //     await waitFor(() => {
  //       expect(screen.getByText('Add')).toBeInTheDocument();
  //     });

  //     const addButton = screen.getByText('Add');
  //     await user.click(addButton);

  //     // Should only have been called once (initial fetch)
  //     expect(fetch).toHaveBeenCalledTimes(1);
  //   });

  //   it('should not add whitespace-only todo', async () => {
  //     const user = userEvent.setup();
      
  //     fetch.mockResolvedValueOnce({
  //       json: async () => [],
  //     });

  //     render(<App />);

  //     await waitFor(() => {
  //       expect(screen.getByPlaceholderText('Add a new todo...')).toBeInTheDocument();
  //     });

  //     const input = screen.getByPlaceholderText('Add a new todo...');
      
  //     await user.type(input, '   ');
  //     await user.click(screen.getByText('Add'));

  //     // Should only have been called once (initial fetch)
  //     expect(fetch).toHaveBeenCalledTimes(1);
  //   });
  // });

  describe('Toggling Todos', () => {
    it('should toggle todo completion status', async () => {
      const user = userEvent.setup();
      const mockTodos = [
        { id: 1, text: 'Test todo', completed: false },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Test todo')).toBeInTheDocument();
      });

      const updatedTodo = { id: 1, text: 'Test todo', completed: true };
      fetch.mockResolvedValueOnce({
        json: async () => updatedTodo,
      });

      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('http://localhost:3001/todos/1', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ completed: true }),
        });
      });
    });

    it('should update completed count when toggling', async () => {
      const user = userEvent.setup();
      const mockTodos = [
        { id: 1, text: 'Test todo', completed: false },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Completed: 0/)).toBeInTheDocument();
      });

      fetch.mockResolvedValueOnce({
        json: async () => ({ id: 1, text: 'Test todo', completed: true }),
      });

      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      await waitFor(() => {
        expect(screen.getByText(/Completed: 1/)).toBeInTheDocument();
      });
    });
  });

  describe('Deleting Todos', () => {
    it('should delete a todo', async () => {
      const user = userEvent.setup();
      const mockTodos = [
        { id: 1, text: 'Test todo', completed: false },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText('Test todo')).toBeInTheDocument();
      });

      fetch.mockResolvedValueOnce({});

      const deleteButton = screen.getByText('Delete');
      await user.click(deleteButton);

      await waitFor(() => {
        expect(screen.queryByText('Test todo')).not.toBeInTheDocument();
        expect(screen.getByText('No todos yet. Add one above!')).toBeInTheDocument();
      });

      expect(fetch).toHaveBeenCalledWith('http://localhost:3001/todos/1', {
        method: 'DELETE',
      });
    });

    it('should update total count after deleting', async () => {
      const user = userEvent.setup();
      const mockTodos = [
        { id: 1, text: 'Test todo 1', completed: false },
        { id: 2, text: 'Test todo 2', completed: false },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Total: 2/)).toBeInTheDocument();
      });

      fetch.mockResolvedValueOnce({});

      const deleteButtons = screen.getAllByText('Delete');
      await user.click(deleteButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/Total: 1/)).toBeInTheDocument();
      });
    });
  });

  describe('Statistics', () => {
    it('should display correct total and completed counts', async () => {
      const mockTodos = [
        { id: 1, text: 'Todo 1', completed: false },
        { id: 2, text: 'Todo 2', completed: true },
        { id: 3, text: 'Todo 3', completed: true },
      ];

      fetch.mockResolvedValueOnce({
        json: async () => mockTodos,
      });

      render(<App />);

      await waitFor(() => {
        expect(screen.getByText(/Total: 3/)).toBeInTheDocument();
        expect(screen.getByText(/Completed: 2/)).toBeInTheDocument();
      });
    });
  });
});
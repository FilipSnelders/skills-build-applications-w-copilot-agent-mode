import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('workout suggestions interactions', () => {
  it('loads the submitted email and ignores a stale response', async () => {
    let resolveFirst!: (response: Response) => void;
    const first = new Promise<Response>((resolve) => { resolveFirst = resolve; });
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input).includes('mona%40example.com')) return first;
      return Promise.resolve(new Response(JSON.stringify({ suggestions: [{ title: 'Strength Circuit', reason: 'Build strength' }] }), { status: 200 }));
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/workouts']}><App /></MemoryRouter>);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await user.clear(screen.getByLabelText('User email'));
    await user.type(screen.getByLabelText('User email'), 'hubot@example.com');
    await user.click(screen.getByRole('button', { name: /find suggestions/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/workouts/suggestions/hubot%40example.com'));
    expect(await screen.findByText('Strength Circuit')).toBeInTheDocument();

    await act(async () => {
      resolveFirst(new Response(JSON.stringify({ suggestions: [{ title: 'Old suggestion', reason: 'Old result' }] }), { status: 200 }));
    });
    expect(screen.queryByText('Old suggestion')).not.toBeInTheDocument();
    expect(screen.getByText('Strength Circuit')).toBeInTheDocument();
  });

  it('shows an error when the API returns an invalid list', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ suggestions: null }), { status: 200 })));
    render(<MemoryRouter initialEntries={['/workouts']}><App /></MemoryRouter>);

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load/i);
  });
});

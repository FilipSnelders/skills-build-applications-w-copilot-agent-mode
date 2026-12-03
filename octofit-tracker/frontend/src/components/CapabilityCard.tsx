import type { ReactNode } from 'react';
import type { ListState } from '../api/useApiList.js';

type Props<T> = {
  title: string;
  description: string;
  emptyText: string;
  state: ListState<T>;
  children?: ReactNode;
  renderItems: (items: T[]) => ReactNode;
};

export function CapabilityCard<T>({ title, description, emptyText, state, children, renderItems }: Props<T>) {
  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {children}
        {state.status === 'loading' && <p role="status">Loading {title.toLowerCase()}...</p>}
        {state.status === 'error' && <p role="alert">Unable to load {title.toLowerCase()}. Please try again.</p>}
        {state.status === 'success' && (state.items.length === 0 ? <p>{emptyText}</p> : renderItems(state.items))}
      </div>
    </section>
  );
}

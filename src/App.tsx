import { store } from "./lib/db";
// @ts-expect-error debugging
window.store = store;

export default function App() {
  return <div className="p-8 text-sm text-ink-400">Roomful</div>;
}

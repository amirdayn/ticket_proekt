export default function Message({ text, error = false }) {
  if (!text) return null;
  return <div className={`message ${error ? "error" : "success"}`}>{text}</div>;
}

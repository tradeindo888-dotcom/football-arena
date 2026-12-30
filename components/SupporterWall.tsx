type Msg = { id: string; display_name: string | null; message: string | null };

export default function SupporterWall({ messages }: { messages: Msg[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {messages.map(m => (
        <div key={m.id} className="card">
          <p className="font-bold text-gold-400">{m.display_name ?? 'Anonymous'}</p>
          <p className="mt-1 text-sm text-gray-300">{m.message}</p>
        </div>
      ))}
    </div>
  );
}
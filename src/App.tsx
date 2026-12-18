import PromptBar from "@/components/PromptBar";

export default function App() {
  const handleSend = (text: string) => {
    console.log("Sent:", text);
  };

  return (
    <div className="min-h-screen bg-[#0B0F1A] flex items-center justify-center p-4">
      <PromptBar
        placeholder="Message Mova…"
        sparkColor="#0014f1"
        onSend={handleSend}
        onStop={() => console.log("Stopped")}
      />
    </div>
  );
}
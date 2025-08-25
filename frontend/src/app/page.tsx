export default function HomePage() {
  return (
    <div className="min-h-screen pt-20">
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-6">Welcome to Solana Instagram</h1>
        <p className="text-muted-foreground mb-6">
          Share your moments on the blockchain. Create posts, connect with others, and explore the decentralized social experience.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 border border-border rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Create Posts</h3>
            <p className="text-muted-foreground">Upload images and share your thoughts with the community.</p>
          </div>
          
          <div className="p-6 border border-border rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Connect</h3>
            <p className="text-muted-foreground">Follow other users and build your network.</p>
          </div>
          
          <div className="p-6 border border-border rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Decentralized</h3>
            <p className="text-muted-foreground">Your content lives on the Solana blockchain forever.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
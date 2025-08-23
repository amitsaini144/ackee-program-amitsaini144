import { useState, useEffect, useMemo } from "react";
import { useConnection, useAnchorWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { Program, AnchorProvider } from "@coral-xyz/anchor";
import idl from "@/anchor-idl/idl.json";
import { SolanaInstagram } from "@/anchor-idl/idl";

export interface UserProfile {
  authority: PublicKey;
  handle: string;
  bio: string;
  avatarUri: string;
  createdAt: number;
  updatedAt: number;
}

export function useUserProfile() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Program ID from your Anchor.toml
  const PROGRAM_ID = new PublicKey("7QvbEk4UHKwWL9UwPT5aR6vPjUDdD4d8RZnjibdk4LwC");

  // Create Anchor provider
  const provider = useMemo(() => {
    if (!wallet) return null;
    return new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
      preflightCommitment: "confirmed",
    });
  }, [connection, wallet]);

  // Create program instance
  const program = useMemo(() => {
    if (!provider) return null;
    return new Program(idl as SolanaInstagram, provider);
  }, [provider]);

  // Derive PDA for profile
  const profilePda = useMemo(() => {
    if (!wallet) return null;
    return PublicKey.findProgramAddressSync([Buffer.from("profile"), wallet.publicKey.toBuffer()], PROGRAM_ID)[0];
  }, [wallet]);

  // Fetch profile data
  const fetchProfile = async () => {
    if (!program || !profilePda) return;

    setIsLoading(true);
    setError(null);

    try {
      // Use the generated types from idl.ts
      const profileAccount = await program.account.userProfile.fetch(profilePda);
      
      // Convert the account data to our interface format
      const userProfile: UserProfile = {
        authority: profileAccount.authority,
        handle: profileAccount.handle,
        bio: profileAccount.bio,
        avatarUri: profileAccount.avatarUri, // This should match the IDL field name
        createdAt: profileAccount.createdAt.toNumber(), // This should match the IDL field name
        updatedAt: profileAccount.updatedAt.toNumber(), // This should match the IDL field name
      };
      
      setProfile(userProfile);
    } catch (err: any) {
      if (err.message.includes("Account does not exist")) {
        setProfile(null);
      } else {
        setError(err.message);
        console.error("Error fetching profile:", err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch profile when wallet or program changes
  useEffect(() => {
    if (wallet && program && profilePda) {
      fetchProfile();
    } else {
      setProfile(null);
    }
  }, [wallet, program, profilePda]);

  return {
    profile,
    isLoading,
    error,
    profilePda,
    refetch: fetchProfile,
  };
}
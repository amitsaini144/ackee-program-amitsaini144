import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SolanaInstagram } from "../target/types/solana_instagram";
import { expect } from "chai";
import * as assert from "assert";

describe("solana-instagram", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.solanaInstagram as Program<SolanaInstagram>;

  function pda(seeds: (Buffer | Uint8Array)[]) {
    return anchor.web3.PublicKey.findProgramAddressSync(seeds, program.programId);
  }

  async function airdrop(connection: any, address: any, amount = 1000000000) {
    await connection.confirmTransaction(await connection.requestAirdrop(address, amount), "confirmed");
  }

  function generateString(length: number, char = "a"): string {
    return char.repeat(length);
  }


  it("Should create profile with valid inputs", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    await program.methods.initialize("user144", "Test user", "https://test.com/avatar.png").accounts({
      user: user.publicKey,
      profile: userProfilePda,
      system_program: anchor.web3.SystemProgram.programId,
    })
      .signers([user])
      .rpc();

    const userProfile = await program.account.userProfile.fetch(userProfilePda);

    expect(userProfile.authority.toBase58()).to.equal(user.publicKey.toBase58());
    expect(userProfile.handle).to.equal("user144");
    expect(userProfile.bio).to.equal("Test user");
    expect(userProfile.avatarUri).to.equal("https://test.com/avatar.png");
    expect(userProfile.createdAt.toNumber()).to.be.greaterThan(0);
    expect(userProfile.updatedAt.toNumber()).to.be.greaterThan(0);
    expect(userProfile.createdAt.toNumber()).to.equal(userProfile.updatedAt.toNumber());
  });

  it("Should create profile with minimum length inputs", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    await program.methods
      .initialize("a", "b", "c")
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const userProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(userProfile.handle).to.equal("a");
    expect(userProfile.bio).to.equal("b");
    expect(userProfile.avatarUri).to.equal("c");
  });

  it("Should create profile with maximum length inputs", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    const maxHandle = generateString(24);
    const maxBio = generateString(150);
    const maxUri = generateString(200);

    await program.methods
      .initialize(maxHandle, maxBio, maxUri)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const userProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(userProfile.handle).to.equal(maxHandle);
    expect(userProfile.bio).to.equal(maxBio);
    expect(userProfile.avatarUri).to.equal(maxUri);
  });

  it("Should set correct timestamps", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    const beforeTime = Math.floor(Date.now() / 1000) - 10;

    await program.methods
      .initialize("timestamptest", "Testing timestamps", "https://test.com")
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const afterTime = Math.floor(Date.now() / 1000);

    const userProfile = await program.account.userProfile.fetch(userProfilePda);
    const createdAt = userProfile.createdAt.toNumber();
    const updatedAt = userProfile.updatedAt.toNumber();

    expect(createdAt).to.be.greaterThanOrEqual(beforeTime);
    expect(createdAt).to.be.lessThanOrEqual(afterTime);
    expect(createdAt).to.equal(updatedAt);
  });

  it("Should fail with empty handle", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    try {
      await program.methods
        .initialize("", "Valid bio", "https://example.com")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc({ commitment: "confirmed" });

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidHandleLength");
      expect(error.error.errorCode.number).to.equal(6000);
    }
  });

  it("Should fail with handle too long (25 chars)", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    const tooLongHandle = generateString(25); // MAX_HANDLE_LENGTH + 1

    try {
      await program.methods
        .initialize(tooLongHandle, "Valid bio", "https://example.com")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidHandleLength");
      expect(error.error.errorCode.number).to.equal(6000);
    }
  });

  it("Should fail with empty bio", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    try {
      await program.methods
        .initialize("validhandle", "", "https://example.com")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidBioLength");
      expect(error.error.errorCode.number).to.equal(6001);
    }
  });

  it("Should fail with bio too long (161 chars)", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    const tooLongBio = generateString(161); // MAX_BIO_LENGTH + 1

    try {
      await program.methods
        .initialize("validhandle", tooLongBio, "https://example.com")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidBioLength");
      expect(error.error.errorCode.number).to.equal(6001);
    }
  });

  it("Should fail with empty avatar URI", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    try {
      await program.methods
        .initialize("validhandle", "Valid bio", "")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();
    } catch (error) {
      expect(error.toString()).to.include("InvalidAvatarUriLength");
    }
  });

  it("Should fail with avatar URI too long (201 chars)", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    const tooLongUri = generateString(201); // MAX_URI_LENGTH + 1

    let should_fail = "This Should Fail";
    try {
      await program.methods
        .initialize("validhandle", "Valid bio", tooLongUri)
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidAvatarUriLength");
      expect(error.error.errorCode.number).to.equal(6002);
    }
  });

  it("Should fail when user tries to create profile twice", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    await program.methods
      .initialize("firstprofile", "First profile bio", "https://first.com")
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const firstProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(firstProfile.handle).to.equal("firstprofile");

    try {
      await program.methods
        .initialize("secondprofile", "Second profile bio", "https://second.com")
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.transactionMessage).to.include("Error processing Instruction 0");
    }
  });

  it("Should generate different PDAs for different users", async () => {
    const user1 = anchor.web3.Keypair.generate();
    const user2 = anchor.web3.Keypair.generate();

    const [user1ProfilePda] = pda([Buffer.from("profile"), user1.publicKey.toBuffer()]);
    const [user2ProfilePda] = pda([Buffer.from("profile"), user2.publicKey.toBuffer()]);

    expect(user1ProfilePda.toBase58()).to.not.equal(user2ProfilePda.toBase58());
  });

  it("Should validate that profile PDA is derived correctly", async () => {
    const user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);

    const [correctPda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);
    const [wrongPda] = pda([Buffer.from("wrong_seed"), user.publicKey.toBuffer()]);

    // This should succeed with correct PDA
    await program.methods
      .initialize("correctpda", "Correct PDA test", "https://correct.com")
      .accounts({
        user: user.publicKey,
        profile: correctPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const user2 = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user2.publicKey);

    try {
      await program.methods
        .initialize("wrongpda", "Wrong PDA test", "https://wrong.com")
        .accounts({
          user: user2.publicKey,
          profile: wrongPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user2])
        .rpc();
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("ConstraintSeeds");
      expect(error.error.errorCode.number).to.equal(2006);
    }
  });
});

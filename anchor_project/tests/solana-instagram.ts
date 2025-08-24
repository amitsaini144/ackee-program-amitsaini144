import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { SolanaInstagram } from "../target/types/solana_instagram";
import { expect } from "chai";
import * as assert from "assert";
import crypto from "crypto";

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

// ========================================
// UPDATE PROFILE TESTS
// ========================================

describe("UPDATE PROFILE TESTS", () => {
  let user: anchor.web3.Keypair;
  let userProfilePda: anchor.web3.PublicKey;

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

  beforeEach(async () => {
    user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);
    [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    // Create initial profile first
    await program.methods
      .initialize("initialhandle", "Initial bio", "https://initial.com/avatar.png")
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();
  });

  it("Should update profile handle only", async () => {
    const newHandle = "newhandle123";

    await new Promise(resolve => setTimeout(resolve, 1000));

    await program.methods
      .updateUserProfile(newHandle, null, null)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
      })
      .signers([user])
      .rpc();

    const updatedProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(updatedProfile.handle).to.equal(newHandle);
    expect(updatedProfile.bio).to.equal("Initial bio");
    expect(updatedProfile.avatarUri).to.equal("https://initial.com/avatar.png");
    expect(updatedProfile.updatedAt.toNumber()).to.be.greaterThan(updatedProfile.createdAt.toNumber());
  });

  it("Should update profile bio only", async () => {
    const newBio = "This is a new updated bio with more content";

    await new Promise(resolve => setTimeout(resolve, 1000));

    await program.methods
      .updateUserProfile(null, newBio, null)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
      })
      .signers([user])
      .rpc();

    const updatedProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(updatedProfile.handle).to.equal("initialhandle");
    expect(updatedProfile.bio).to.equal(newBio);
    expect(updatedProfile.avatarUri).to.equal("https://initial.com/avatar.png");
    expect(updatedProfile.updatedAt.toNumber()).to.be.greaterThan(updatedProfile.createdAt.toNumber());
  });

  it("Should update profile avatar URI only", async () => {
    const newAvatarUri = "https://newavatar.com/profile.jpg";

    await new Promise(resolve => setTimeout(resolve, 1000));

    await program.methods
      .updateUserProfile(null, null, newAvatarUri)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
      })
      .signers([user])
      .rpc();

    const updatedProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(updatedProfile.handle).to.equal("initialhandle");
    expect(updatedProfile.bio).to.equal("Initial bio");
    expect(updatedProfile.avatarUri).to.equal(newAvatarUri);
    expect(updatedProfile.updatedAt.toNumber()).to.be.greaterThan(updatedProfile.createdAt.toNumber());
  });

  it("Should update multiple profile fields at once", async () => {
    const newHandle = "multihandle";
    const newBio = "Multiple fields updated bio";
    const newAvatarUri = "https://multi.com/avatar.jpg";

    await new Promise(resolve => setTimeout(resolve, 1000));

    await program.methods
      .updateUserProfile(newHandle, newBio, newAvatarUri)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
      })
      .signers([user])
      .rpc();

    const updatedProfile = await program.account.userProfile.fetch(userProfilePda);
    expect(updatedProfile.handle).to.equal(newHandle);
    expect(updatedProfile.bio).to.equal(newBio);
    expect(updatedProfile.avatarUri).to.equal(newAvatarUri);
    expect(updatedProfile.updatedAt.toNumber()).to.be.greaterThan(updatedProfile.createdAt.toNumber());
  });

  it("Should fail when no fields are provided for update", async () => {
    try {
      await program.methods
        .updateUserProfile(null, null, null)
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("NoFieldsToUpdate");
      expect(error.error.errorCode.number).to.equal(6010);
    }
  });

  it("Should fail when handle is too long", async () => {
    const tooLongHandle = generateString(25); // MAX_HANDLE_LENGTH + 1

    try {
      await program.methods
        .updateUserProfile(tooLongHandle, null, null)
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidHandleLength");
      expect(error.error.errorCode.number).to.equal(6000);
    }
  });

  it("Should fail when bio is too long", async () => {
    const tooLongBio = generateString(161); // MAX_BIO_LENGTH + 1

    try {
      await program.methods
        .updateUserProfile(null, tooLongBio, null)
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidBioLength");
      expect(error.error.errorCode.number).to.equal(6001);
    }
  });

  it("Should fail when avatar URI is too long", async () => {
    const tooLongUri = generateString(201); // MAX_URI_LENGTH + 1

    try {
      await program.methods
        .updateUserProfile(null, null, tooLongUri)
        .accounts({
          user: user.publicKey,
          profile: userProfilePda,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidAvatarUriLength");
      expect(error.error.errorCode.number).to.equal(6002);
    }
  });

  it("Should fail when unauthorized user tries to update profile", async () => {
    const unauthorizedUser = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, unauthorizedUser.publicKey);

    try {
      await program.methods
        .updateUserProfile("unauthorized", null, null)
        .accounts({
          user: unauthorizedUser.publicKey,
          profile: userProfilePda,
        })
        .signers([unauthorizedUser])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("ConstraintSeeds");
      expect(error.error.errorCode.number).to.equal(2006);
    }
  });

  it("Should preserve existing values when updating only some fields", async () => {
    const originalProfile = await program.account.userProfile.fetch(userProfilePda);
    const originalCreatedAt = originalProfile.createdAt.toNumber();

    await new Promise(resolve => setTimeout(resolve, 1000));

    // Update only bio
    await program.methods
      .updateUserProfile(null, "Updated bio only", null)
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
      })
      .signers([user])
      .rpc();

    const updatedProfile = await program.account.userProfile.fetch(userProfilePda);

    // Check that unchanged fields remain the same
    expect(updatedProfile.handle).to.equal("initialhandle");
    expect(updatedProfile.avatarUri).to.equal("https://initial.com/avatar.png");
    expect(updatedProfile.createdAt.toNumber()).to.equal(originalCreatedAt);

    // Check that updated field changed
    expect(updatedProfile.bio).to.equal("Updated bio only");
    expect(updatedProfile.updatedAt.toNumber()).to.be.greaterThan(originalCreatedAt);
  });
});

// ========================================
// ADD POST TESTS
// ========================================

describe("ADD POST TESTS", () => {
  let user: anchor.web3.Keypair;
  let userProfilePda: anchor.web3.PublicKey;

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

  beforeEach(async () => {
    user = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user.publicKey);
    [userProfilePda] = pda([Buffer.from("profile"), user.publicKey.toBuffer()]);

    // Create profile first (required for posting)
    await program.methods
      .initialize("postuser", "User who posts", "https://postuser.com/avatar.png")
      .accounts({
        user: user.publicKey,
        profile: userProfilePda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();
  });

  it("Should create post with valid inputs", async () => {
    const mediaUri = "https://example.com/image.jpg";
    const content = "This is my first post content!";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    await program.methods
      .createPost(mediaUri, content)
      .accounts({
        creator: user.publicKey,
        post: postPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const post = await program.account.post.fetch(postPda);
    expect(post.creator.toBase58()).to.equal(user.publicKey.toBase58());
    expect(post.content).to.equal(content);
    expect(post.mediaUri).to.equal(mediaUri);
    expect(post.likeCount.toNumber()).to.equal(0);
    expect(post.commentCount.toNumber()).to.equal(0);
    expect(post.createdAt.toNumber()).to.be.greaterThan(0);
    expect(post.updatedAt.toNumber()).to.equal(post.createdAt.toNumber());
  });

  it("Should create post with minimum length inputs", async () => {
    const mediaUri = "a";
    const content = "b";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)

    ]);

    await program.methods
      .createPost(mediaUri, content)
      .accounts({
        creator: user.publicKey,
        post: postPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const post = await program.account.post.fetch(postPda);
    expect(post.content).to.equal(content);
    expect(post.mediaUri).to.equal(mediaUri);
  });

  it("Should create post with maximum length inputs", async () => {
    const maxContent = generateString(280); // MAX_TEXT_LENGTH
    const maxMediaUri = generateString(200); // MAX_URI_LENGTH

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(maxMediaUri, 'utf8')).digest().slice(0, 4)

    ]);

    await program.methods
      .createPost(maxMediaUri, maxContent)
      .accounts({
        creator: user.publicKey,
        post: postPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc({skipPreflight: true});

    const post = await program.account.post.fetch(postPda);
    expect(post.content).to.equal(maxContent);
    expect(post.mediaUri).to.equal(maxMediaUri);
  });

  it("Should set correct timestamps for post", async () => {
    const mediaUri = "https://timestamp.com/image.jpg";
    const content = "Testing post timestamps";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    const beforeTime = Math.floor(Date.now() / 1000) - 10;

    await program.methods
      .createPost(mediaUri, content)
      .accounts({
        creator: user.publicKey,
        post: postPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const afterTime = Math.floor(Date.now() / 1000);

    const post = await program.account.post.fetch(postPda);
    const createdAt = post.createdAt.toNumber();
    const updatedAt = post.updatedAt.toNumber();

    expect(createdAt).to.be.greaterThanOrEqual(beforeTime);
    expect(createdAt).to.be.lessThanOrEqual(afterTime);
    expect(createdAt).to.equal(updatedAt);
  });

  it("Should fail with empty content", async () => {
    const mediaUri = "https://example.com/image.jpg";
    const content = "";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    try {
      await program.methods
        .createPost(mediaUri, content)
        .accounts({
          creator: user.publicKey,
          post: postPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidContentLength");
      expect(error.error.errorCode.number).to.equal(6003);
    }
  });

  it("Should fail with content too long (281 chars)", async () => {
    const mediaUri = "https://example.com/image.jpg";
    const tooLongContent = generateString(281); // MAX_TEXT_LENGTH + 1

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    try {
      await program.methods
        .createPost(mediaUri, tooLongContent)
        .accounts({
          creator: user.publicKey,
          post: postPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidContentLength");
      expect(error.error.errorCode.number).to.equal(6003);
    }
  });

  it("Should fail with empty media URI", async () => {
    const mediaUri = "";
    const content = "Valid content";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    try {
      await program.methods
        .createPost(mediaUri, content)
        .accounts({
          creator: user.publicKey,
          post: postPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidMediaUriLength");
      expect(error.error.errorCode.number).to.equal(6004);
    }
  });

  it("Should fail with media URI too long (201 chars)", async () => {
    const tooLongMediaUri = generateString(201); // MAX_URI_LENGTH + 1
    const content = "Valid content";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(tooLongMediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    try {
      await program.methods
        .createPost(tooLongMediaUri, content)
        .accounts({
          creator: user.publicKey,
          post: postPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("InvalidMediaUriLength");
      expect(error.error.errorCode.number).to.equal(6004);
    }
  });

  it("Should generate different PDAs for different posts by same user", async () => {
    const mediaUri1 = "https://example.com/image1.jpg";
    const mediaUri2 = "https://example.com/image2.jpg";
    const content = "Same content, different media";

    const [postPda1] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri1, 'utf8')).digest().slice(0, 4)
    ]);

    const [postPda2] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri2, 'utf8')).digest().slice(0, 4)
    ]);

    expect(postPda1.toBase58()).to.not.equal(postPda2.toBase58());

    // Create both posts
    await program.methods
      .createPost(mediaUri1, content)
      .accounts({
        creator: user.publicKey,
        post: postPda1,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    await program.methods
      .createPost(mediaUri2, content)
      .accounts({
        creator: user.publicKey,
        post: postPda2,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const post1 = await program.account.post.fetch(postPda1);
    const post2 = await program.account.post.fetch(postPda2);

    expect(post1.mediaUri).to.equal(mediaUri1);
    expect(post2.mediaUri).to.equal(mediaUri2);
  });

  it("Should initialize all reaction counts to zero", async () => {
    const mediaUri = "https://reactions.com/image.jpg";
    const content = "Testing reaction counts";

    const [postPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    await program.methods
      .createPost(mediaUri, content)
      .accounts({
        creator: user.publicKey,
        post: postPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const post = await program.account.post.fetch(postPda);
    expect(post.likeCount.toNumber()).to.equal(0);
    expect(post.dislikeCount.toNumber()).to.equal(0);
    expect(post.loveCount.toNumber()).to.equal(0);
    expect(post.hahaCount.toNumber()).to.equal(0);
    expect(post.wowCount.toNumber()).to.equal(0);
    expect(post.sadCount.toNumber()).to.equal(0);
    expect(post.angryCount.toNumber()).to.equal(0);
  });

  it("Should validate that post PDA is derived correctly", async () => {
    const mediaUri = "https://correctpda.com/image.jpg";
    const content = "Correct PDA test";

    const [correctPda] = pda([
      Buffer.from("post"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    const [wrongPda] = pda([
      Buffer.from("wrong_seed"),
      user.publicKey.toBuffer(),
      crypto.createHash('sha256').update(Buffer.from(mediaUri, 'utf8')).digest().slice(0, 4)
    ]);

    // This should succeed with correct PDA
    await program.methods
      .createPost(mediaUri, content)
      .accounts({
        creator: user.publicKey,
        post: correctPda,
        system_program: anchor.web3.SystemProgram.programId,
      })
      .signers([user])
      .rpc();

    const user2 = anchor.web3.Keypair.generate();
    await airdrop(provider.connection, user2.publicKey);

    try {
      await program.methods
        .createPost(mediaUri, content)
        .accounts({
          creator: user2.publicKey,
          post: wrongPda,
          system_program: anchor.web3.SystemProgram.programId,
        })
        .signers([user2])
        .rpc();

      expect.fail("Should have thrown an error");
    } catch (error) {
      expect(error.error.errorCode.code).to.equal("ConstraintSeeds");
      expect(error.error.errorCode.number).to.equal(2006);
    }
  });
});
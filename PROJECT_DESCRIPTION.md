# Project Description

**Deployed Frontend URL:** https://program-amitsaini144-7s5b.vercel.app/

**Solana Program ID:** o7WMnMvBfhf21mXMeoi2yAdmfiCsEaKGZE3DHT1E1qF

## Project Overview

### Description
A social media Dapp like instagram where user can create and upadate profile PDA, and create PDAs posts. 

### Key Features
- **Create Profile**: User can create Profile PDA with their wallet.
- **Update Profile**: User can edit their profile handle, bio, image.
- **Create Post**: User can create posts with their accounts.
- **Delete Post** User can delete their posts and claim their SOL.
  
### How to Use the dApp
1. **Connect Wallet**
2. **Create Profile**: Enter handle name, bio and upload image and save to create profile.
3. **Edit Profile**: Use "Edit Profile" button and enter new values to upad the profile.
4. **Create Post**: Click on "+ Post" button to create a post.
5. **Delete Post** Hover over a post and click on three dot and click delete menu to delete post and SOL will be refunded.

## Program Architecture
The Dapp with a unique profile with a user account and posts related to it.

### PDA Usage
For profile used [b"profile", user.key().as_ref()] as seeds as user is unique to single profile and post used [b"post", creator.key().as_ref(), &hash(media_uri.as_bytes()).to_bytes()[..4], profile.key().as_ref()] as a user profile can make multiple posts so media url hash to give a uniqueness.

**PDAs Used:**
- User PDA: seeds [b"profile", user.key().as_ref()] for only profile per account.
- Post PDA: seeds [b"post", creator.key().as_ref(), &hash(media_uri.as_bytes()).to_bytes()[..4], profile.key().as_ref()] for multiple posts.

### Program Instructions
**Instructions Implemented:**
- **Initialize Profile**: Create a unique profile for a account with handle name, bio, image uri and default values.
- **Update Profile**: Simply updates the profile handle, bio and image uri.
- **Add post**: Creates a PDA account that holds the content and media uri for profiles account.
- **Delete post** Delete Post PDA.

### Account Structure
```rust
pub struct Post {
    pub profile: Pubkey,
    pub creator: Pubkey,
    #[max_len(MAX_TEXT_LENGTH)]
    pub content: String,
    #[max_len(MAX_URI_LENGTH)]
    pub media_uri: String,
    pub like_count: u64,
    pub dislike_count: u64,
    pub love_count: u64,
    pub haha_count: u64,
    pub wow_count: u64,
    pub sad_count: u64,
    pub angry_count: u64,
    pub comment_count: u64,
    pub created_at: u64,
    pub updated_at: u64,
}
```

## Testing

### Test Coverage
Tested the happy tests of creation of profile and posts and unhappy tests with invalid values.

**Happy Path Tests:**
- **Create Profile**: Create a user profile with a keypair user and vaild inputs.
- **Update Profile**: Updates the user profile handle, bio and image uri.
- **Create Post**: Create post with vaild input vales.
- **Delete Post**: Delete post of vaild user.

**Unhappy Path Tests:**
- **Create Multiple profile**: Failed while trying to create another profile of already present user account.
- **Invaild Update Profile**: Failed while upadting invaild inputs values lengths.
- **Invaild Post Creation** :Failed to create post with invalid inputs value lengths.
- **Unauthorized user delete**: One user cannot delete posts of another.

### Running Tests
```bash
yarn install
anchor test
```

### Additional Notes for Evaluators

I created more instruction than mentioned above but unable to completely test them and implement in the  frontend so mentioned only those which are completed. As it was my first full solana project so faced some issues and didn't manage time properly but will complete this Dapp even after the deadline because this is fun and learnd a lot.
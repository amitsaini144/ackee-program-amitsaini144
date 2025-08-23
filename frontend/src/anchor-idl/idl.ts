/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/solana_instagram.json`.
 */
export type SolanaInstagram = {
    "address": "7QvbEk4UHKwWL9UwPT5aR6vPjUDdD4d8RZnjibdk4LwC",
    "metadata": {
      "name": "solanaInstagram",
      "version": "0.1.0",
      "spec": "0.1.0",
      "description": "Created with Anchor"
    },
    "instructions": [
      {
        "name": "initialize",
        "discriminator": [
          175,
          175,
          109,
          31,
          13,
          152,
          155,
          237
        ],
        "accounts": [
          {
            "name": "user",
            "writable": true,
            "signer": true
          },
          {
            "name": "profile",
            "writable": true,
            "pda": {
              "seeds": [
                {
                  "kind": "const",
                  "value": [
                    112,
                    114,
                    111,
                    102,
                    105,
                    108,
                    101
                  ]
                },
                {
                  "kind": "account",
                  "path": "user"
                }
              ]
            }
          },
          {
            "name": "systemProgram",
            "address": "11111111111111111111111111111111"
          }
        ],
        "args": [
          {
            "name": "handle",
            "type": "string"
          },
          {
            "name": "bio",
            "type": "string"
          },
          {
            "name": "avatarUri",
            "type": "string"
          }
        ]
      }
    ],
    "accounts": [
      {
        "name": "userProfile",
        "discriminator": [
          32,
          37,
          119,
          205,
          179,
          180,
          13,
          194
        ]
      }
    ],
    "errors": [
      {
        "code": 6000,
        "name": "invalidHandleLength",
        "msg": "Invalid handle length"
      },
      {
        "code": 6001,
        "name": "invalidBioLength",
        "msg": "Invalid bio length"
      },
      {
        "code": 6002,
        "name": "invalidAvatarUriLength",
        "msg": "Invalid avatar uri length"
      },
      {
        "code": 6003,
        "name": "invalidContentLength",
        "msg": "Invalid content length"
      },
      {
        "code": 6004,
        "name": "invalidMediaUriLength",
        "msg": "Invalid media uri length"
      },
      {
        "code": 6005,
        "name": "invalidReactionType",
        "msg": "Invalid reaction type"
      },
      {
        "code": 6006,
        "name": "invalidCommentLength",
        "msg": "Invalid comment length"
      },
      {
        "code": 6007,
        "name": "invalidFollowLength",
        "msg": "Invalid follow length"
      },
      {
        "code": 6008,
        "name": "invalidPostLength",
        "msg": "Invalid post length"
      },
      {
        "code": 6009,
        "name": "profileAlreadyExists",
        "msg": "Profile already exists"
      }
    ],
    "types": [
      {
        "name": "userProfile",
        "type": {
          "kind": "struct",
          "fields": [
            {
              "name": "authority",
              "type": "pubkey"
            },
            {
              "name": "handle",
              "type": "string"
            },
            {
              "name": "bio",
              "type": "string"
            },
            {
              "name": "avatarUri",
              "type": "string"
            },
            {
              "name": "createdAt",
              "type": "u64"
            },
            {
              "name": "updatedAt",
              "type": "u64"
            }
          ]
        }
      }
    ]
  };
  
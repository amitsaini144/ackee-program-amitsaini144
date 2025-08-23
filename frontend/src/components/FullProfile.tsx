"use client";

import React from "react";
import { useUserProfile } from "@/components/hooks/useUserProfile";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UploadButton } from "@/utils/uploadthing";

export function FullProfile() {
    const { profile, isLoading, error, refetch } = useUserProfile();

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen pt-20">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">Loading...</h1>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen pt-20">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4 text-red-600">Error</h1>
                    <p className="text-muted-foreground mb-4">{error}</p>
                    <Button onClick={refetch}>Retry</Button>
                </div>
            </div>
        );
    }

    if (!profile) {
        return null;
    }

    return (
        <div className="min-h-screen pt-20">
            {/* Profile Header Section */}
            <div className="max-w-4xl mx-auto p-6">
                <div className="flex items-start space-x-6 mb-8">
                    {/* Profile Photo */}
                    <div className="flex-shrink-0">
                        {profile.avatarUri ? (
                            <img
                                src={profile.avatarUri}
                                alt="Profile Avatar"
                                className="w-32 h-32 rounded-full object-cover border-4 border-border"
                                onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                }}
                            />
                        ) : (
                            <div className="w-32 h-32 rounded-full bg-muted flex items-center justify-center border-4 border-border">
                                <span className="text-4xl text-muted-foreground">👤</span>
                            </div>
                        )}
                    </div>

                    {/* Profile Info */}
                    <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-4">
                            <h1 className="text-3xl font-bold">@{profile.handle}</h1>
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => toast.info("Edit profile coming soon!")}
                            >
                                Edit Profile
                            </Button>
                        </div>
                        <p className="text-lg text-muted-foreground mb-2">{profile.bio}</p>
                        <div className="flex space-x-6 text-sm text-muted-foreground">
                            <span><strong>Member since:</strong> {new Date(profile.createdAt * 1000).toLocaleDateString()}</span>
                            <span><strong>Last updated:</strong> {new Date(profile.updatedAt * 1000).toLocaleDateString()}</span>
                        </div>
                    </div>
                </div>

                {/* Divider */}
                <div className="border-t border-border mb-8"></div>

                {/* Posts Section */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold mb-6">Posts</h2>

                    {/* Posts Grid - Currently Empty */}
                    <div className="text-center py-12">
                        <h3 className="text-xl font-semibold mb-2">No posts yet</h3>
                        <UploadButton
                            endpoint="imageUploader"
                            onClientUploadComplete={(res) => {
                                console.log("Files: ", res);
                                toast.success("First post uploaded!");
                                // TODO: Save post to blockchain
                            }}
                            onUploadError={(error: Error) => {
                                toast.error(`Upload failed: ${error.message}`);
                            }}
                            appearance={{
                                button: "bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-4  font-medium dark:bg-primary/90 dark:hover:bg-primary/80 dark:text-primary-foreground"
                            }}
                            content={{
                                button: "➕"
                            }}
                            
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
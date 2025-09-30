"use client";

import { useState } from "react";
import { Button } from "./Button";
import { Input } from "./Input";
import { Edit, Save, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { SocialIcons, GenericIcons } from "./SocialIcons";
import styles from "./SocialLinksGrid.module.css";

interface SocialLinksGridProps {
  socialLinks: {
    website?: string;
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
    facebook?: string;
    twitch?: string;
    snapchat?: string;
    pinterest?: string;
    discord?: string;
    patreon?: string;
    reddit?: string;
    paypal?: string;
    depop?: string;
    steam?: string;
    spotify?: string;
  };
  onUpdate: (links: any) => Promise<void>;
  isUpdating?: boolean;
}

const SOCIAL_PLATFORMS = [
  {
    key: "website",
    name: "Website",
    icon: GenericIcons.website,
    color: "#3B82F6",
    placeholder: "https://yourwebsite.com",
    example: "https://yourwebsite.com"
  },
  {
    key: "tiktok",
    name: "TikTok",
    icon: SocialIcons.tiktok,
    color: "#000000",
    placeholder: "https://www.tiktok.com/@username",
    example: "https://www.tiktok.com/@mriamfamous"
  },
  {
    key: "patreon",
    name: "Patreon", 
    icon: SocialIcons.patreon,
    color: "#FF424D",
    placeholder: "https://www.patreon.com/username",
    example: "https://www.patreon.com/username"
  },
  {
    key: "twitch",
    name: "Twitch",
    icon: SocialIcons.twitch,
    color: "#9146FF",
    placeholder: "https://www.twitch.tv/username",
    example: "https://www.twitch.tv/username"
  },
  {
    key: "twitter",
    name: "Twitter",
    icon: SocialIcons.twitter,
    color: "#1DA1F2",
    placeholder: "https://twitter.com/username",
    example: "https://twitter.com/username"
  },
  {
    key: "reddit",
    name: "Reddit",
    icon: SocialIcons.reddit,
    color: "#FF4500",
    placeholder: "https://www.reddit.com/user/username",
    example: "https://www.reddit.com/user/username"
  },
  {
    key: "paypal",
    name: "PayPal",
    icon: SocialIcons.paypal,
    color: "transparent",
    placeholder: "https://paypal.me/username",
    example: "https://paypal.me/username"
  },

  {
    key: "snapchat",
    name: "Snapchat",
    icon: SocialIcons.snapchat,
    color: "#FFFC00",
    placeholder: "https://www.snapchat.com/add/username",
    example: "https://www.snapchat.com/add/username"
  },
  {
    key: "discord",
    name: "Discord",
    icon: SocialIcons.discord,
    color: "#5865F2",
    placeholder: "https://discord.gg/serverid",
    example: "https://discord.gg/serverid"
  },
  {
    key: "youtube",
    name: "YouTube",
    icon: SocialIcons.youtube,
    color: "#FF0000",
    placeholder: "https://www.youtube.com/c/channel",
    example: "https://www.youtube.com/c/channel"
  },
  {
    key: "instagram",
    name: "Instagram",
    icon: SocialIcons.instagram,
    color: "#E4405F",
    placeholder: "https://www.instagram.com/username",
    example: "https://www.instagram.com/username"
  },
  {
    key: "facebook",
    name: "Facebook",
    icon: SocialIcons.facebook,
    color: "#1877F2",
    placeholder: "https://www.facebook.com/username",
    example: "https://www.facebook.com/username"
  },
  {
    key: "linkedin",
    name: "LinkedIn",
    icon: SocialIcons.linkedin,
    color: "#0A66C2",
    placeholder: "https://www.linkedin.com/in/username",
    example: "https://www.linkedin.com/in/username"
  },
  {
    key: "steam",
    name: "Steam",
    icon: SocialIcons.steam,
    color: "transparent",
    placeholder: "https://steamcommunity.com/id/username",
    example: "https://steamcommunity.com/id/username"
  },
  {
    key: "spotify",
    name: "Spotify",
    icon: SocialIcons.spotify,
    color: "#1DB954",
    placeholder: "https://open.spotify.com/user/username",
    example: "https://open.spotify.com/user/username"
  }
];

export const SocialLinksGrid = ({ socialLinks, onUpdate, isUpdating = false }: SocialLinksGridProps) => {
  const [editingLink, setEditingLink] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [tempLinks, setTempLinks] = useState(socialLinks);

  const handleEditClick = (platformKey: string) => {
    setEditingLink(platformKey);
    setEditValue(tempLinks[platformKey as keyof typeof tempLinks] || "");
  };

  const handleSave = async (platformKey: string) => {
    try {
      const trimmedValue = editValue.trim();
      
      // Validate URL if provided
      if (trimmedValue && !isValidUrl(trimmedValue)) {
        toast.error('Please enter a valid URL');
        return;
      }
      
      const updatedLinks = {
        ...tempLinks,
        [platformKey]: trimmedValue || undefined
      };
      
      console.log('Saving social links:', updatedLinks);
      
      setTempLinks(updatedLinks);
      setEditingLink(null);
      setEditValue("");
      
      await onUpdate(updatedLinks);
      toast.success(`${SOCIAL_PLATFORMS.find(p => p.key === platformKey)?.name} link updated!`);
    } catch (error) {
      console.error('Error updating social link:', error);
      toast.error('Failed to update link');
    }
  };
  
  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const handleCancel = () => {
    setEditingLink(null);
    setEditValue("");
  };

  const handleRemove = async (platformKey: string) => {
    try {
      const updatedLinks = {
        ...tempLinks,
        [platformKey]: undefined
      };
      
      setTempLinks(updatedLinks);
      await onUpdate(updatedLinks);
      toast.success(`${SOCIAL_PLATFORMS.find(p => p.key === platformKey)?.name} link removed!`);
    } catch (error) {
      console.error('Error removing social link:', error);
      toast.error('Failed to remove link');
    }
  };

  const getDisplayUrl = (url: string) => {
    if (url.length > 30) {
      return url.substring(0, 30) + "...";
    }
    return url;
  };

  return (
    <div className={styles.socialLinksGrid}>
      <div className={styles.gridHeader}>
        <h3>Social Links</h3>
        <p>Add your social media and platform links to your profile</p>
      </div>
      
      <div className={styles.platformsGrid}>
        {SOCIAL_PLATFORMS.map((platform) => {
          const currentUrl = tempLinks[platform.key as keyof typeof tempLinks];
          const isEditing = editingLink === platform.key;
          
          return (
            <div 
              key={platform.key}
              className={`${styles.platformCard} ${currentUrl ? styles.hasLink : styles.noLink}`}
              style={{ '--platform-color': platform.color } as React.CSSProperties}
            >
              <div className={styles.platformHeader}>
                <div className={styles.platformIcon}>
                  {platform.icon}
                </div>
                <div className={styles.platformName}>
                  {platform.name}
                </div>
                <div className={styles.platformActions}>
                  {isEditing ? (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSave(platform.key)}
                        disabled={isUpdating}
                        className={styles.actionButton}
                      >
                        <Save size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCancel}
                        className={styles.actionButton}
                      >
                        <X size={14} />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditClick(platform.key)}
                        className={styles.actionButton}
                      >
                        <Edit size={14} />
                      </Button>
                      {currentUrl && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemove(platform.key)}
                          disabled={isUpdating}
                          className={styles.actionButton}
                        >
                          <X size={14} />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
              
              {isEditing ? (
                <div className={styles.editSection}>
                  <Input
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    placeholder={platform.placeholder}
                    className={styles.editInput}
                    autoFocus
                  />
                </div>
              ) : (
                <div className={styles.linkSection}>
                  {currentUrl ? (
                    <div className={styles.linkContent}>
                      <span className={styles.linkUrl}>
                        {getDisplayUrl(currentUrl)}
                      </span>
                      <a 
                        href={currentUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={styles.externalLink}
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  ) : (
                    <span className={styles.noLinkText}>
                      No link added
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

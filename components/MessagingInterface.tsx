import React, { useState, useEffect } from 'react';
import { EmojiPicker } from './EmojiPicker';
import { FileUploadModal } from './FileUploadModal';
import { useMessaging } from '../hooks/useMessaging';
import { useAuth } from '../helpers/useAuth';
import { MessageStatus } from './MessageStatus';
import { OnlineStatus } from './OnlineStatus';
import { SwipeableMessage } from './SwipeableMessage';
import { MediaPreview } from './MediaPreview';
import { AdminMessage } from './AdminMessage';
import { AdminMessageService } from '../helpers/adminMessageService';
import { ChatBackgroundModal } from './ChatBackgroundModal';
import { BackgroundIcon } from './BackgroundIcon';
import { useChatBackground } from '../hooks/useChatBackground';
import { formatMessageTimestamp, formatMessageTime } from '../helpers/timeUtils';

interface MessagingInterfaceProps {
  onNewConversationClick: () => void;
  targetUsername?: string; // optional deep link to open/create chat with this username
  targetUserId?: string;   // optional direct user id to open/create chat
}

const MessagingInterface: React.FC<MessagingInterfaceProps> = ({ onNewConversationClick, targetUsername, targetUserId }) => {
  const auth = useAuth();
  const user = auth?.user;
  const {
    conversations,
    adminConversations,
    spamMessages,
    currentConversation,
    currentMessages,
    sendMessage,
    startConversation,
    selectConversation,
    loadConversations,
    moveFromSpam,
    clearCurrentConversation
  } = useMessaging();

  // Chat background system
  const {
    currentBackground,
    isModalOpen,
    selectBackground,
    openBackgroundModal,
    closeBackgroundModal,
    getBackgroundCSS
  } = useChatBackground({ 
    userMembership: 'pro' // TODO: Get actual user membership from user object
  });

  const [messageText, setMessageText] = useState('');
  const [activeTab, setActiveTab] = useState<'conversations' | 'spam'>('conversations');
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isFileUploadOpen, setIsFileUploadOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [emojiPickerPosition, setEmojiPickerPosition] = useState({ x: 0, y: 0 });
  const [fileUploadPosition, setFileUploadPosition] = useState({ x: 0, y: 0 });
  const [isBootstrappingChat, setIsBootstrappingChat] = useState(false);

  // If a target user (id or username) was passed, try to select existing or create new conversation
  useEffect(() => {
    if ((!targetUsername && !targetUserId) || !user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        setIsBootstrappingChat(true);
        // First, check if we already have a conversation with this user
        const existing = conversations.find((c) => {
          if (!c.other_participant) return false;
          if (targetUserId && c.other_participant.id === targetUserId) return true;
          if (targetUsername && c.other_participant.username === targetUsername) return true;
          return false;
        });
        if (existing) {
          if (!cancelled) await selectConversation(existing);
          setIsBootstrappingChat(false);
          return;
        }
        // Determine user id if only username is provided
        let otherId = targetUserId;
        if (!otherId && targetUsername) {
          const { data, error } = await (await import('../utils/supabase/client')).default
            .from('profiles')
            .select('id, username')
            .eq('username', targetUsername)
            .single();
          if (error || !data) return;
          otherId = data.id;
        }
        if (cancelled || !otherId) return;
        // Create conversation and reload/select via hook method
        const createdId = await startConversation(otherId);
        // Ensure we have the new list and select explicitly if not already selected
        await loadConversations();
        const updated = conversations.find((c) => c.id === createdId)
          || conversations.find((c) => c.other_participant && (c.other_participant.id === otherId));
        if (updated) {
          await selectConversation(updated);
        }
      } catch {}
      finally {
        setIsBootstrappingChat(false);
      }
    })();
    return () => { cancelled = true; };
  }, [targetUsername, targetUserId, user?.id, conversations, selectConversation, startConversation, loadConversations]);

  // Secondary guard: if conversations load later, auto-select matching conversation
  useEffect(() => {
    if ((!targetUsername && !targetUserId) || !user?.id) return;
    if (currentConversation) return;
    const match = conversations.find((c) => {
      if (!c.other_participant) return false;
      if (targetUserId && c.other_participant.id === targetUserId) return true;
      if (targetUsername && c.other_participant.username === targetUsername) return true;
      return false;
    });
    if (match) {
      selectConversation(match);
    }
  }, [conversations, currentConversation, user?.id, targetUsername, targetUserId, selectConversation]);

  const handleSendMessage = async () => {
    if (!messageText.trim() && !attachedFile) return;
    if (!currentConversation) return;

    try {
      if (attachedFile) {
        // Handle file upload - determine file type
        const fileType = attachedFile.type.startsWith('image/') ? 'image' : 
                        attachedFile.type.startsWith('video/') ? 'video' : 'file';
        await sendMessage(currentConversation.id, messageText, fileType);
      } else {
        await sendMessage(currentConversation.id, messageText, 'text');
      }
      setMessageText('');
      setAttachedFile(null);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleEmojiClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setEmojiPickerPosition({ x: rect.left, y: rect.top - 300 });
    setIsEmojiPickerOpen(true);
  };

  const handleEmojiSelect = (emoji: string) => {
    setMessageText(prev => prev + emoji);
    setIsEmojiPickerOpen(false);
  };

  const handleFileUploadClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setFileUploadPosition({ x: rect.left, y: rect.top - 200 });
    setIsFileUploadOpen(true);
  };

  const handleFileSelect = (file: File) => {
    setAttachedFile(file);
    setIsFileUploadOpen(false);
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
  };

  // Message action handlers
  const handleReplyToMessage = (message: any) => {
    console.log('Reply to message:', message.id);
  };

  const handleDeleteMessage = (message: any) => {
    console.log('Delete message:', message.id);
  };

  const handleCopyMessage = (message: any) => {
    navigator.clipboard.writeText(message.content);
    console.log('Message copied to clipboard');
  };

  const handleMoreActions = (message: any) => {
    console.log('More actions for message:', message.id);
  };

  if (!currentConversation) {
    return (
      <div style={{
        height: '100vh',
        maxWidth: '900px',
        width: '90%',
        margin: '0 auto',
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa',
          borderRadius: '12px 12px 0 0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <h1 style={{
              fontSize: '24px',
              fontWeight: '700',
              margin: 0,
              color: '#1a1a1a',
              marginRight: '20px'
            }}>Messages</h1>
            <input
              type="text"
              placeholder="Search conversations..."
              style={{
                flex: 1,
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '20px',
                outline: 'none',
                fontSize: '14px',
                backgroundColor: 'white',
                color: '#1a1a1a'
              }}
            />
            <div 
              style={{
                position: 'relative',
                width: '40px',
                height: '40px',
                backgroundColor: '#007bff',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                cursor: 'pointer',
                fontSize: '20px',
                fontWeight: 'bold',
                boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
                transition: 'transform 0.2s ease',
                marginLeft: '12px',
                marginTop: '8px',
                marginBottom: '8px'
              }}
              onClick={() => onNewConversationClick()}
            >
              +
              {/* Unread message notification badge */}
              {conversations.some(conv => conv.unread_count && conv.unread_count > 0) && (
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '-8px',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  borderRadius: '50%',
                  width: '20px',
                  height: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  border: '2px solid white',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                  zIndex: 10
                }}>
                  {conversations.reduce((total, conv) => total + (conv.unread_count || 0), 0)}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Tabs for Conversations and Spam */}
        <div style={{
          display: 'flex',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa'
        }}>
          <button
            onClick={() => setActiveTab('conversations')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              color: activeTab === 'conversations' ? '#007bff' : '#6b7280',
              borderBottom: activeTab === 'conversations' ? '2px solid #007bff' : '2px solid transparent',
              backgroundColor: activeTab === 'conversations' ? 'white' : 'transparent',
              transition: 'all 0.2s ease'
            }}
          >
            Conversations ({conversations.length})
          </button>
          <button
            onClick={() => setActiveTab('spam')}
            style={{
              flex: 1,
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              color: activeTab === 'spam' ? '#007bff' : '#6b7280',
              borderBottom: activeTab === 'spam' ? '2px solid #007bff' : '2px solid transparent',
              backgroundColor: activeTab === 'spam' ? 'white' : 'transparent',
              transition: 'all 0.2s ease'
            }}
          >
            Spam ({spamMessages.length})
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {activeTab === 'conversations' ? (
            conversations.length === 0 && adminConversations.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#666', padding: '40px 20px' }}>
                No conversations yet. Click the + button to start a new conversation.
              </p>
            ) : (
              <>
                {/* Admin Conversations */}
                {adminConversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '12px 20px',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s ease',
                      borderBottom: '1px solid #f0f0f0',
                      borderLeft: '3px solid #8b5cf6',
                      backgroundColor: '#faf5ff'
                    }}
                    onClick={() => selectConversation(conversation)}
                  >
                    <div style={{ position: 'relative' }}>
                      <img
                        src="/admin-avatar.svg"
                        alt="Admin"
                        style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          marginRight: '16px',
                          border: '2px solid #f0f0f0'
                        }}
                      />
                      <div style={{
                        position: 'absolute',
                        top: '-4px',
                        right: '-4px',
                        backgroundColor: '#8b5cf6',
                        color: 'white',
                        fontSize: '8px',
                        fontWeight: 'bold',
                        padding: '2px 4px',
                        borderRadius: '4px',
                        border: '1px solid white',
                        zIndex: 10
                      }}>ADMIN</div>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{
                          fontSize: '16px',
                          fontWeight: '600',
                          margin: 0,
                          color: '#333'
                        }}>
                          Admin Messages
                        </h3>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          {conversation.updated_at ? formatMessageTimestamp(conversation.updated_at) : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                        <p style={{
                          fontSize: '14px',
                          color: '#666',
                          margin: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {conversation.last_message?.content || 'No messages yet'}
                        </p>
                        {conversation.unread_count && conversation.unread_count > 0 && (
                          <div style={{
                            backgroundColor: '#007bff',
                            color: 'white',
                            fontSize: '12px',
                            borderRadius: '12px',
                            width: '20px',
                            height: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: '8px'
                          }}>
                            {conversation.unread_count}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Regular Conversations */}
                {conversations.map((conversation) => (
                  <div
                    key={conversation.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '12px 20px',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s ease',
                      borderBottom: '1px solid #f0f0f0'
                    }}
                    onClick={() => selectConversation(conversation)}
                  >
                    <div style={{ position: 'relative' }}>
                      <img
                        src={conversation.other_participant?.avatar_url || '/placeholder-user.jpg'}
                        alt={conversation.other_participant?.display_name || 'User'}
                        style={{
                          width: '60px',
                          height: '60px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          marginRight: '16px',
                          border: '2px solid #f0f0f0'
                        }}
                      />
                      <OnlineStatus
                        isOnline={false}
                        lastSeen={undefined}
                        size="md"
                      />
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{
                          fontSize: '16px',
                          fontWeight: '600',
                          margin: 0,
                          color: '#333'
                        }}>
                          {conversation.other_participant?.display_name || conversation.other_participant?.username || 'Unknown User'}
                        </h3>
                        <span style={{ fontSize: '12px', color: '#666' }}>
                          {conversation.updated_at ? formatMessageTimestamp(conversation.updated_at) : ''}
                        </span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                        <p style={{
                          fontSize: '14px',
                          color: '#666',
                          margin: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {conversation.last_message?.content || 'No messages yet'}
                        </p>
                        {conversation.unread_count && conversation.unread_count > 0 && (
                          <div style={{
                            backgroundColor: '#007bff',
                            color: 'white',
                            fontSize: '12px',
                            borderRadius: '12px',
                            width: '20px',
                            height: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginLeft: '8px'
                          }}>
                            {conversation.unread_count}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )
          ) : (
            spamMessages.length === 0 ? (
              <p style={{ textAlign: 'center', color: '#666', padding: '40px 20px' }}>
                No spam messages.
              </p>
            ) : (
              spamMessages.map((message) => (
                <div
                  key={message.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s ease',
                    borderBottom: '1px solid #f0f0f0',
                    borderLeft: '3px solid #ef4444'
                  }}
                  onClick={() => selectConversation(message as any)}
                >
                  <div style={{ position: 'relative' }}>
                    <img
                      src={message.sender?.avatar_url || '/placeholder-user.jpg'}
                      alt={message.sender?.display_name || 'User'}
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        marginRight: '16px',
                        border: '2px solid #f0f0f0'
                      }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        margin: 0,
                        color: '#333'
                      }}>
                        {message.sender?.display_name || message.sender?.username || 'Unknown User'}
                      </h3>
                      <span style={{ fontSize: '12px', color: '#666' }}>
                        {formatMessageTimestamp(message.created_at)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px' }}>
                      <p style={{
                        fontSize: '14px',
                        color: '#666',
                        margin: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {message.content || 'File attachment'}
                      </p>
                      <button
                        onClick={(e) => { e.stopPropagation(); moveFromSpam(message.id); }}
                        style={{
                          background: '#10b981',
                          border: 'none',
                          borderRadius: '4px',
                          padding: '4px 8px',
                          color: 'white',
                          fontSize: '12px',
                          cursor: 'pointer',
                          marginLeft: '8px'
                        }}
                      >
                        Move from Spam
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div style={{
        height: '100vh',
        maxWidth: '900px',
        width: '90%',
        margin: '0 auto',
        backgroundColor: 'white',
        border: '1px solid #ddd',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}>
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#f8f9fa',
          borderRadius: '12px 12px 0 0'
        }}>
          <button
            onClick={clearCurrentConversation}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              marginRight: '16px',
              color: '#007bff',
              padding: '8px'
            }}
          >
            ← Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <div style={{ position: 'relative' }}>
              <img
                src={currentConversation?.other_participant?.avatar_url || '/placeholder-user.jpg'}
                alt={currentConversation?.other_participant?.display_name || 'User'}
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  marginRight: '16px',
                  border: '2px solid #f0f0f0'
                }}
              />
              <OnlineStatus
                isOnline={false}
                lastSeen={undefined}
                size="md"
              />
            </div>

            <div>
              <h2 style={{
                fontSize: '18px',
                fontWeight: '600',
                margin: 0,
                color: '#333'
              }}>
                {currentConversation?.other_participant?.display_name || currentConversation?.other_participant?.username || 'Unknown User'}
              </h2>
              <p style={{
                fontSize: '14px',
                color: '#28a745',
                margin: 0,
                fontWeight: '500'
              }}>
                Active now
              </p>
            </div>
          </div>
        </div>

        <div 
          style={{ 
            flex: 1,
            padding: '24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            background: getBackgroundCSS() || 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
          }}
        >
          {currentMessages.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666' }}>No messages yet. Start the conversation!</p>
          ) : (
            currentMessages.map((message) => {
              const isAdminMessage = (message as any).message_type === 'admin_notification';
              const isOwnMessage = message.sender_id === user?.id;
              
              return (
                <div key={message.id} style={{
                  display: 'flex',
                  justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
                  marginBottom: '12px'
                }}>
                  {isAdminMessage ? (
                    <AdminMessage
                      message={message}
                      isOwnMessage={isOwnMessage}
                      onReply={!isOwnMessage ? () => handleReplyToMessage(message) : undefined}
                    />
                  ) : (
                    <SwipeableMessage
                      isOwnMessage={isOwnMessage}
                      onReply={!isOwnMessage ? () => handleReplyToMessage(message) : undefined}
                      onDelete={() => handleDeleteMessage(message)}
                      onCopy={() => handleCopyMessage(message)}
                      onMore={() => handleMoreActions(message)}
                    >
                      <div style={{
                        maxWidth: '60%',
                        padding: '12px 20px',
                        fontSize: '15px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: isOwnMessage ? '20px 20px 5px 20px' : '20px 20px 20px 5px',
                        backgroundColor: isOwnMessage ? '#007bff' : 'white',
                        color: isOwnMessage ? 'white' : '#333'
                      }}>
                        {/* Media content */}
                        {message.message_type === 'image' && message.attachment_url && (
                          <div style={{ marginBottom: '8px' }}>
                            <img
                              src={message.attachment_url}
                              alt="Shared image"
                              style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px', cursor: 'pointer', maxHeight: '200px' }}
                              onClick={() => window.open(message.attachment_url, '_blank')}
                            />
                          </div>
                        )}
                        
                        {message.message_type === 'video' && message.attachment_url && (
                          <div style={{ marginBottom: '8px' }}>
                            <video
                              src={message.attachment_url}
                              controls
                              style={{ maxWidth: '100%', height: 'auto', borderRadius: '8px', maxHeight: '200px' }}
                            />
                          </div>
                        )}

                        {/* Text content */}
                        {message.content && (
                          <p style={{ margin: '0 0 6px 0' }}>{message.content}</p>
                        )}

                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          justifyContent: isOwnMessage ? 'flex-end' : 'flex-start'
                        }}>
                          {message.sender_id === user?.id ? (
                            <MessageStatus
                              status={message.read_at ? 'read' : 'sent'}
                              timestamp={formatMessageTime(message.created_at)}
                              className="text-white"
                            />
                          ) : (
                            <span style={{ fontSize: '11px', opacity: 0.7 }}>
                              {formatMessageTime(message.created_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </SwipeableMessage>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* File Preview */}
        {attachedFile && (
          <div style={{
            padding: '12px 24px',
            borderTop: '1px solid #e0e0e0',
            backgroundColor: '#f8f9fa',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            <MediaPreview
              file={attachedFile}
              onRemove={removeAttachedFile}
              onSend={handleSendMessage}
              className="w-full"
            />
          </div>
        )}

        <div style={{
          padding: '20px 24px',
          borderTop: '1px solid #e0e0e0',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          backgroundColor: 'white',
          borderRadius: '0 0 12px 12px'
        }}>
          <button 
            onClick={handleFileUploadClick}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '50%',
              transition: 'background-color 0.2s ease'
            }}
          >📎</button>
          <input
            type="text"
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                handleSendMessage();
              }
            }}
            style={{
              flex: 1,
              padding: '14px 20px',
              borderRadius: '25px',
              border: '1px solid #e0e0e0',
              outline: 'none',
              fontSize: '15px',
              backgroundColor: '#f8f9fa',
              transition: 'all 0.2s ease',
              color: '#1a1a1a'
            }}
          />
          <button 
            onClick={handleEmojiClick}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '8px',
              borderRadius: '50%',
              transition: 'background-color 0.2s ease'
            }}
          >😊</button>
          <BackgroundIcon 
            onClick={openBackgroundModal}
            isActive={isModalOpen}
          />
          <button 
            onClick={handleSendMessage}
            style={{
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '50%',
              width: '48px',
              height: '48px',
              cursor: 'pointer',
              fontSize: '18px',
              boxShadow: '0 4px 12px rgba(0,123,255,0.3)',
              transition: 'transform 0.2s ease'
            }}
          >
            →
          </button>
        </div>
      </div>

      {/* File Upload Modal */}
      <FileUploadModal
        isOpen={isFileUploadOpen}
        onClose={() => setIsFileUploadOpen(false)}
        onFileSelect={handleFileSelect}
        position={{ top: fileUploadPosition.y, left: fileUploadPosition.x }}
      />

      {/* Emoji Picker */}
      <EmojiPicker
        isOpen={isEmojiPickerOpen}
        onClose={() => setIsEmojiPickerOpen(false)}
        onEmojiSelect={handleEmojiSelect}
        position={{ top: emojiPickerPosition.y, left: emojiPickerPosition.x }}
      />

      {/* Chat Background Modal */}
      <ChatBackgroundModal
        isOpen={isModalOpen}
        onClose={closeBackgroundModal}
        onSelectBackground={selectBackground}
        userMembership="pro" // TODO: Get actual user membership
        currentBackgroundId={currentBackground?.id}
      />

    </>
  );
};

export default MessagingInterface;

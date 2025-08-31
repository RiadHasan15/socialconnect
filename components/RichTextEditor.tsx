import React, { useState, useRef, useEffect } from 'react';
import { Bold, Italic, Link, Hash, AtSign, MapPin, Clock, Save, X, Sparkles } from 'lucide-react';
import { Button } from './Button';
import styles from './RichTextEditor.module.css';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  showHashtagSuggestions?: boolean;
  showLocationTags?: boolean;
  showScheduling?: boolean;
  onSaveDraft?: () => void;
}

interface HashtagSuggestion {
  tag: string;
  count: number;
  trending: boolean;
}

interface LocationSuggestion {
  name: string;
  type: 'city' | 'country' | 'venue';
  coordinates?: [number, number];
}

const TRENDING_HASHTAGS: HashtagSuggestion[] = [
  { tag: 'tipsnap', count: 12500, trending: true },
  { tag: 'creativity', count: 8900, trending: true },
  { tag: 'art', count: 15600, trending: false },
  { tag: 'photography', count: 9800, trending: true },
  { tag: 'lifestyle', count: 7200, trending: false },
  { tag: 'fashion', count: 11400, trending: true },
  { tag: 'music', count: 6700, trending: false },
  { tag: 'travel', count: 8900, trending: true },
  { tag: 'food', count: 5600, trending: false },
  { tag: 'fitness', count: 4900, trending: false },
];

const LOCATION_SUGGESTIONS: LocationSuggestion[] = [
  { name: 'London, UK', type: 'city' },
  { name: 'New York, NY', type: 'city' },
  { name: 'Paris, France', type: 'city' },
  { name: 'Tokyo, Japan', type: 'city' },
  { name: 'Los Angeles, CA', type: 'city' },
  { name: 'Coffee Shop Downtown', type: 'venue' },
  { name: 'Central Park', type: 'venue' },
  { name: 'Art Gallery', type: 'venue' },
];

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Write something...",
  maxLength = 2200,
  showHashtagSuggestions = true,
  showLocationTags = true,
  showScheduling = false,
  onSaveDraft
}) => {
  const [cursorPosition, setCursorPosition] = useState(0);
  const [showHashtags, setShowHashtags] = useState(false);
  const [showLocations, setShowLocations] = useState(false);
  const [hashtagQuery, setHashtagQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [scheduleDate, setScheduleDate] = useState<string>('');
  const [scheduleTime, setScheduleTime] = useState<string>('');
  const [showScheduler, setShowScheduler] = useState(false);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const cursor = e.target.selectionStart;
    
    onChange(newValue);
    setCursorPosition(cursor);

    // Check for hashtag trigger
    const beforeCursor = newValue.substring(0, cursor);
    const hashtagMatch = beforeCursor.match(/#(\w*)$/);
    if (hashtagMatch) {
      setHashtagQuery(hashtagMatch[1]);
      setShowHashtags(true);
      setShowLocations(false);
    } else {
      setShowHashtags(false);
    }

    // Check for location trigger
    const locationMatch = beforeCursor.match(/@(\w*)$/);
    if (locationMatch) {
      setLocationQuery(locationMatch[1]);
      setShowLocations(true);
      setShowHashtags(false);
    } else {
      setShowLocations(false);
    }

    if (!hashtagMatch && !locationMatch) {
      setShowHashtags(false);
      setShowLocations(false);
    }
  };

  const insertText = (textToInsert: string, replaceLength: number = 0) => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart - replaceLength;
    const end = textarea.selectionEnd;
    const newValue = value.substring(0, start) + textToInsert + value.substring(end);
    
    onChange(newValue);
    
    // Set cursor position after inserted text
    setTimeout(() => {
      const newCursorPos = start + textToInsert.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }, 0);
  };

  const formatText = (format: 'bold' | 'italic') => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    
    let formattedText = '';
    switch (format) {
      case 'bold':
        formattedText = selectedText ? `**${selectedText}**` : '**bold text**';
        break;
      case 'italic':
        formattedText = selectedText ? `*${selectedText}*` : '*italic text*';
        break;
    }
    
    const newValue = value.substring(0, start) + formattedText + value.substring(end);
    onChange(newValue);
    
    // Set cursor position
    setTimeout(() => {
      const newStart = start + (format === 'bold' ? 2 : 1);
      const newEnd = newStart + (selectedText || (format === 'bold' ? 'bold text' : 'italic text')).length;
      textarea.setSelectionRange(newStart, newEnd);
      textarea.focus();
    }, 0);
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      const linkText = prompt('Enter link text:') || url;
      insertText(`[${linkText}](${url})`);
    }
  };

  const selectHashtag = (hashtag: string) => {
    const beforeCursor = value.substring(0, cursorPosition);
    const hashtagMatch = beforeCursor.match(/#(\w*)$/);
    if (hashtagMatch) {
      const replaceLength = hashtagMatch[0].length;
      insertText(`#${hashtag} `, replaceLength);
    }
    setShowHashtags(false);
  };

  const selectLocation = (location: string) => {
    const beforeCursor = value.substring(0, cursorPosition);
    const locationMatch = beforeCursor.match(/@(\w*)$/);
    if (locationMatch) {
      const replaceLength = locationMatch[0].length;
      insertText(`@${location} `, replaceLength);
    }
    setShowLocations(false);
  };

  const filteredHashtags = TRENDING_HASHTAGS.filter(h => 
    h.tag.toLowerCase().includes(hashtagQuery.toLowerCase())
  ).slice(0, 8);

  const filteredLocations = LOCATION_SUGGESTIONS.filter(l => 
    l.name.toLowerCase().includes(locationQuery.toLowerCase())
  ).slice(0, 6);

  const schedulePost = () => {
    if (scheduleDate && scheduleTime) {
      const scheduledFor = new Date(`${scheduleDate}T${scheduleTime}`);
      console.log('Post scheduled for:', scheduledFor);
      setShowScheduler(false);
    }
  };

  return (
    <div className={styles.editorContainer}>
      {/* Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.formatButtons}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => formatText('bold')}
            className={styles.toolbarButton}
          >
            <Bold size={16} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => formatText('italic')}
            className={styles.toolbarButton}
          >
            <Italic size={16} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={insertLink}
            className={styles.toolbarButton}
          >
            <Link size={16} />
          </Button>
          
          <div className={styles.separator} />
          
          {showHashtagSuggestions && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertText('#')}
              className={styles.toolbarButton}
            >
              <Hash size={16} />
            </Button>
          )}
          
          {showLocationTags && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertText('@')}
              className={styles.toolbarButton}
            >
              <MapPin size={16} />
            </Button>
          )}
        </div>

        <div className={styles.utilityButtons}>
          {showScheduling && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowScheduler(!showScheduler)}
              className={styles.toolbarButton}
            >
              <Clock size={16} />
            </Button>
          )}
          
          {onSaveDraft && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSaveDraft}
              className={styles.toolbarButton}
            >
              <Save size={16} />
            </Button>
          )}
        </div>
      </div>

      {/* Scheduler */}
      {showScheduler && (
        <div className={styles.scheduler}>
          <div className={styles.schedulerHeader}>
            <h4>Schedule Post</h4>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowScheduler(false)}
            >
              <X size={16} />
            </Button>
          </div>
          <div className={styles.schedulerInputs}>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
            <input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              onClick={schedulePost}
              disabled={!scheduleDate || !scheduleTime}
            >
              Schedule
            </Button>
          </div>
        </div>
      )}

      {/* Text Area */}
      <div className={styles.textareaContainer}>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleTextChange}
          placeholder={placeholder}
          maxLength={maxLength}
          className={styles.textarea}
          rows={6}
        />
        
        {/* Character Count */}
        <div className={styles.characterCount}>
          <span className={value.length > maxLength * 0.9 ? styles.warning : ''}>
            {value.length}/{maxLength}
          </span>
        </div>

        {/* Hashtag Suggestions */}
        {showHashtags && filteredHashtags.length > 0 && (
          <div className={styles.suggestions}>
            <div className={styles.suggestionsHeader}>
              <Hash size={14} />
              <span>Trending Hashtags</span>
            </div>
            <div className={styles.suggestionsList}>
              {filteredHashtags.map((hashtag) => (
                <button
                  key={hashtag.tag}
                  type="button"
                  className={styles.suggestionItem}
                  onClick={() => selectHashtag(hashtag.tag)}
                >
                  <div className={styles.suggestionText}>
                    <span className={styles.suggestionTag}>#{hashtag.tag}</span>
                    {hashtag.trending && <Sparkles size={12} className={styles.trendingIcon} />}
                  </div>
                  <span className={styles.suggestionCount}>
                    {hashtag.count.toLocaleString()} posts
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Location Suggestions */}
        {showLocations && filteredLocations.length > 0 && (
          <div className={styles.suggestions}>
            <div className={styles.suggestionsHeader}>
              <MapPin size={14} />
              <span>Locations</span>
            </div>
            <div className={styles.suggestionsList}>
              {filteredLocations.map((location) => (
                <button
                  key={location.name}
                  type="button"
                  className={styles.suggestionItem}
                  onClick={() => selectLocation(location.name)}
                >
                  <div className={styles.suggestionText}>
                    <span className={styles.suggestionTag}>{location.name}</span>
                  </div>
                  <span className={styles.suggestionType}>
                    {location.type}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Helper Text */}
      <div className={styles.helperText}>
        <p>
          Use <strong>**bold**</strong> and <em>*italic*</em> formatting. 
          Type # for hashtags and @ for locations.
        </p>
      </div>
    </div>
  );
};

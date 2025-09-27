import React, { useState, useRef } from 'react';
import { Play, Download, X, Image as ImageIcon, Video as VideoIcon } from 'lucide-react';

interface MediaPreviewProps {
  file: File;
  onRemove: () => void;
  onSend: () => void;
  className?: string;
}

export const MediaPreview: React.FC<MediaPreviewProps> = ({
  file,
  onRemove,
  onSend,
  className = ''
}) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setIsLoading(false);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const isImage = file.type.startsWith('image/');
  const isVideo = file.type.startsWith('video/');

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center p-4 bg-gray-100 dark:bg-gray-800 rounded-lg ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-gray-600 dark:text-gray-400">Loading preview...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`flex items-center justify-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="text-red-500 mb-2">
            <ImageIcon size={24} />
          </div>
          <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          {isImage ? (
            <ImageIcon size={16} className="text-blue-500" />
          ) : (
            <VideoIcon size={16} className="text-purple-500" />
          )}
          <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
            {file.name}
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleDownload}
            className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
            title="Download"
          >
            <Download size={14} />
          </button>
          <button
            onClick={onRemove}
            className="p-1 text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400 transition-colors"
            title="Remove"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="relative">
        {isImage ? (
          <div className="relative">
            <img
              src={previewUrl}
              alt={file.name}
              className="w-full h-48 object-cover"
              onError={() => setError('Failed to load image preview')}
            />
          </div>
        ) : isVideo ? (
          <div className="relative">
            <video
              ref={videoRef}
              src={previewUrl}
              className="w-full h-48 object-cover"
              controls={false}
              onError={() => setError('Failed to load video preview')}
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30">
              <button
                onClick={() => videoRef.current?.play()}
                className="bg-white bg-opacity-90 hover:bg-opacity-100 rounded-full p-3 transition-all"
              >
                <Play size={24} className="text-gray-800 ml-1" />
              </button>
            </div>
          </div>
        ) : null}

        {/* File info overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-3">
          <div className="text-white text-sm">
            <div className="font-medium">{file.name}</div>
            <div className="text-xs opacity-75">{formatFileSize(file.size)}</div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-3 bg-gray-50 dark:bg-gray-700">
        <div className="flex items-center justify-between">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {isImage ? 'Image' : 'Video'} • {formatFileSize(file.size)}
          </div>
          <button
            onClick={onSend}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export default MediaPreview;

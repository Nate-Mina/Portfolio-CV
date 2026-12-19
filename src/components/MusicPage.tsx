import React from 'react';
import DomInNATElyApp, {
  MusicGalleryControlCommand,
  MusicGalleryPlaybackSnapshot,
} from '../music-gallery/App';
import { JekyllTheme } from '../types';

interface MusicPageProps {
  currentTheme?: JekyllTheme;
  isActiveTab?: boolean;
  onOpenTerminal?: () => void;
  onOpenCustomQr?: (url: string, title: string) => void;
  externalControl?: MusicGalleryControlCommand | null;
  onPlaybackStateChange?: (snapshot: MusicGalleryPlaybackSnapshot) => void;
}

export const MusicPage: React.FC<MusicPageProps> = ({
  currentTheme,
  isActiveTab = true,
  externalControl,
  onPlaybackStateChange,
}) => {
  return (
    <div
      className="w-full music-gallery-wrapper"
      data-theme={currentTheme?.isLight ? 'light' : 'dark'}
      data-theme-id={currentTheme?.id || 'midnight'}
    >
      <DomInNATElyApp
        externalIsDarkMode={currentTheme ? !currentTheme.isLight : undefined}
        isActiveTab={isActiveTab}
        externalControl={externalControl}
        onPlaybackStateChange={onPlaybackStateChange}
      />
    </div>
  );
};

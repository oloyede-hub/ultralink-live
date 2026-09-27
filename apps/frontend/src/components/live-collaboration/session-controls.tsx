import { useEffect, useState, type ReactNode } from 'react';
import { Mic, MicOff, Camera, CameraOff, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { LocalSources } from '@/features/live-collaboration/types/media.types';
export function SessionControls({
  sources,
  deviceSettings,
  canEnd,
  onEnd,
  muted,
  onMute,
  pending,
  enabled = true,
}: {
  sources: LocalSources;
  deviceSettings?: ReactNode;
  canEnd: boolean;
  onEnd: () => void;
  muted: boolean;
  onMute: () => void;
  pending: boolean;
  enabled?: boolean;
}) {
  const [mic, setMic] = useState(() => sources.audio?.getAudioTracks()[0]?.enabled ?? true),
    [camera, setCamera] = useState(() => sources.camera?.getVideoTracks()[0]?.enabled ?? true),
    [confirm, setConfirm] = useState(false);
  useEffect(() => {
    sources.audio?.getAudioTracks().forEach((track) => {
      track.enabled = mic;
    });
  }, [sources.audio, mic]);
  useEffect(() => {
    sources.camera?.getVideoTracks().forEach((track) => {
      track.enabled = camera;
    });
  }, [sources.camera, camera]);
  const toggleMic = () => {
    sources.audio?.getAudioTracks().forEach((t) => {
      t.enabled = !mic;
    });
    setMic(!mic);
  };
  const toggleCamera = () => {
    sources.camera?.getVideoTracks().forEach((t) => {
      t.enabled = !camera;
    });
    setCamera(!camera);
  };
  return (
    <div className="room-media-controls flex items-center">
      <Button
        size="sm"
        className="h-12 rounded-full px-5"
        variant="outline"
        leftIcon={mic ? <Mic /> : <MicOff />}
        onClick={toggleMic}
        disabled={!sources.audio}
        title={
          sources.audio
            ? mic
              ? 'Mute microphone'
              : 'Unmute microphone'
            : 'Select a microphone in device settings'
        }
        aria-pressed={!mic}
      >
        {' '}
        {mic ? 'Mic' : 'Mic off'}
      </Button>
      {sources.camera && (
        <Button
          size="sm"
          className="h-12 rounded-full px-5"
          variant="outline"
          aria-label={camera ? 'Stop camera' : 'Start camera'}
          aria-pressed={!camera}
          leftIcon={camera ? <Camera /> : <CameraOff />}
          onClick={toggleCamera}
        >
          {camera ? 'Camera' : 'Camera off'}
        </Button>
      )}
      <Button
        size="sm"
        className="h-12 rounded-full px-5"
        variant="outline"
        aria-label={muted ? 'Enable speaker' : 'Mute speaker'}
        aria-pressed={muted}
        leftIcon={muted ? <VolumeX /> : <Volume2 />}
        onClick={onMute}
      >
        {muted ? 'Speaker off' : 'Speaker'}
      </Button>
      {deviceSettings}
      {canEnd && enabled && (
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setConfirm(true)}
          disabled={!enabled || pending}
        >
          End Session
        </Button>
      )}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="dark collaboration-surface">
          <DialogHeader>
            <DialogTitle>End this clinical session?</DialogTitle>
            <DialogDescription>
              This ends the session for every participant. Use Leave to exit on your own.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep session open
            </Button>
            <Button variant="destructive" disabled={pending} onClick={onEnd}>
              End for everyone
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

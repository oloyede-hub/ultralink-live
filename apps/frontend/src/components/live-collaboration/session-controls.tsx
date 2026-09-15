import { useState, type ReactNode } from 'react';
import { Mic, MicOff, Camera, CameraOff, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { LocalSources } from './media.types';
export function SessionControls({
  sources,
  deviceSettings,
  canEnd,
  onEnd,
  muted,
  onMute,
  pending,
}: {
  sources: LocalSources;
  deviceSettings?: ReactNode;
  canEnd: boolean;
  onEnd: () => void;
  muted: boolean;
  onMute: () => void;
  pending: boolean;
}) {
  const [mic, setMic] = useState(true),
    [camera, setCamera] = useState(true),
    [confirm, setConfirm] = useState(false);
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
    <div className="flex flex-wrap gap-2 rounded-lg border border-slate-700 bg-slate-900 p-3">
      <Button size="sm" variant="outline" leftIcon={mic ? <Mic /> : <MicOff />} onClick={toggleMic}>
        {' '}
        {mic ? 'Mute' : 'Unmute'}
      </Button>
      {sources.camera && (
        <Button
          size="sm"
          variant="outline"
          leftIcon={camera ? <Camera /> : <CameraOff />}
          onClick={toggleCamera}
        >
          {camera ? 'Stop video' : 'Start video'}
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        leftIcon={muted ? <VolumeX /> : <Volume2 />}
        onClick={onMute}
      >
        {muted ? 'Enable audio' : 'Mute speaker'}
      </Button>
      {deviceSettings}
      {canEnd && (
        <Button size="sm" variant="destructive" onClick={() => setConfirm(true)}>
          End Session
        </Button>
      )}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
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

import { useEffect, useRef, useState } from 'react';

export default function LiveKitCall({token,serverUrl,callType='video',canPublish=true,live=false,onGift,onEnd}) {
  const remoteRef=useRef(null);
  const localRef=useRef(null);
  const roomRef=useRef(null);
  const [status,setStatus]=useState('Connecting…');
  const [error,setError]=useState('');
  const [micOn,setMicOn]=useState(true);
  const [cameraOn,setCameraOn]=useState(true);
  useEffect(()=>{
    let room=null;
    let mounted=true;
    const attachRemote=(track)=>{
      if(!remoteRef.current)return;
      track.attach().forEach(element=>{
        element.autoplay=true;
        element.playsInline=true;
        if(track.kind==='video'){
          element.style.width='100%';
          element.style.maxHeight='68vh';
          element.style.objectFit='cover';
          element.style.borderRadius='16px';
        }
        remoteRef.current.appendChild(element);
      });
    };
    (async()=>{
      const {Room,RoomEvent,Track}=await import('livekit-client');
      room=new Room({adaptiveStream:true,dynacast:true});
      roomRef.current=room;
      room.on(RoomEvent.TrackSubscribed,attachRemote);
      room.on(RoomEvent.TrackUnsubscribed,track=>track.detach().forEach(element=>element.remove()));
      room.on(RoomEvent.Disconnected,()=>{if(mounted)setStatus('Disconnected');});
      await room.connect(serverUrl,token);
      if(canPublish){
        await room.localParticipant.setMicrophoneEnabled(true);
        if(callType==='video'){
          await room.localParticipant.setCameraEnabled(true);
          const camera=room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
          if(camera&&localRef.current)camera.attach(localRef.current);
        }
      }
      room.remoteParticipants.forEach(participant=>participant.trackPublications.forEach(publication=>{if(publication.track)attachRemote(publication.track);}));
      if(mounted)setStatus('Connected');
    })().catch(e=>{if(mounted)setError(e?.message||'Unable to connect to the media service.');});
    return ()=>{mounted=false;roomRef.current=null;if(room)room.disconnect();if(remoteRef.current)remoteRef.current.replaceChildren();};
  },[token,serverUrl,callType,canPublish]);
  return <div className="livekit-call"><div className="call-status">{error||status}</div>{canPublish&&callType==='video'&&<video ref={localRef} className="local-video" autoPlay muted playsInline/>}<div ref={remoteRef} className="remote-media"/><div className="call-controls">{canPublish&&<button onClick={()=>{const next=!micOn;roomRef.current?.localParticipant.setMicrophoneEnabled(next);setMicOn(next);}}>{micOn?'Mute mic':'Unmute mic'}</button>}{canPublish&&callType==='video'&&<button onClick={()=>{const next=!cameraOn;roomRef.current?.localParticipant.setCameraEnabled(next);setCameraOn(next);}}>{cameraOn?'Turn camera off':'Turn camera on'}</button>}{live&&<button onClick={onGift}>Send gift</button>}<button onClick={onEnd}>{live?(canPublish?'End Live':'Leave Live'):'End call'}</button></div></div>;
}

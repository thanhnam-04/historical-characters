import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Avatar from "./DragonAvatar.jsx";

const AvatarSession = createContext(null);
const modelKey = (model) =>
  model ? `${model.id}:${model.url}` : "legacy-model";

// The portal target stays the same while its DOM parent moves between the chat
// slot and a hidden parking area. React and WebGL keep the current viewer alive.
export function ChatAvatarProvider({ children }) {
  const [target] = useState(() => {
    const element = document.createElement("div");
    element.className = "chat-avatar-root";
    return element;
  });
  const parking = useRef(null);
  const consumer = useRef(null);
  const viewer = useRef(null);
  const selected = useRef(null);
  const [display, setDisplay] = useState(null);
  const [active, setActive] = useState(false);
  const attach = useCallback(
    (host, options) => {
      const lease = { ...options, key: modelKey(options.model) };
      consumer.current = lease;
      selected.current = lease;
      host.append(target);
      setDisplay({ model: options.model, stageId: options.stageId });
      setActive(true);
      if (viewer.current?.key === lease.key) {
        viewer.current.instance.activate();
        options.onReady?.(viewer.current.instance);
      }
      return () => {
        if (consumer.current !== lease) return;
        lease.onReady?.(null);
        consumer.current = null;
        viewer.current?.instance.pause();
        parking.current?.append(target);
        setActive(false);
      };
    },
    [target],
  );
  const onReady = useCallback((instance) => {
    viewer.current = instance ? { instance, key: selected.current.key } : null;
    consumer.current?.onReady?.(instance);
  }, []);
  const update = useCallback((options) => {
    const lease = consumer.current;
    if (!lease) return;
    const key = modelKey(options.model);
    const callbackChanged = lease.onReady !== options.onReady;
    if (key !== lease.key || callbackChanged) lease.onReady?.(null);
    Object.assign(lease, options, { key });
    if (callbackChanged && viewer.current?.key === key)
      options.onReady?.(viewer.current.instance);
    setDisplay({ model: options.model, stageId: options.stageId });
  }, []);
  const session = useMemo(() => ({ attach, update }), [attach, update]);
  return (
    <AvatarSession.Provider value={session}>
      {children}
      <div ref={parking} hidden aria-hidden="true" />
      {display &&
        createPortal(
          <Avatar
            model={display.model}
            stageId={display.stageId}
            onReady={onReady}
            active={active}
            reuse
          />,
          target,
        )}
    </AvatarSession.Provider>
  );
}

export default function ChatAvatar({ model, onReady, stageId }) {
  const session = useContext(AvatarSession);
  const slot = useRef(null);
  const options = useRef(null);
  options.current = { model, onReady, stageId };
  useLayoutEffect(() => {
    if (session) return session.attach(slot.current, options.current);
  }, [session]);
  useLayoutEffect(() => {
    session?.update({ model, onReady, stageId });
  }, [session, model, onReady, stageId]);
  return session ? (
    <div ref={slot} className="chat-avatar-slot" />
  ) : (
    <Avatar model={model} onReady={onReady} stageId={stageId} reuse />
  );
}

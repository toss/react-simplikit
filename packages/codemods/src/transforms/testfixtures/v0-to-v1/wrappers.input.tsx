import { createElement, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { ImpressionArea, useBooleanState, useImpressionRef, useInterval, useStorageState, useThrottle } from 'react-simplikit';
import { SECOND } from '@libs/datetime';
import DEFAULT_MS from './delay';

type AreaProps = ComponentProps<typeof ImpressionArea>;
type RevealProps = { impressionOptions?: Pick<AreaProps, 'timeThreshold'> };

export function useDevTools() {
  return useStorageState<boolean>('dev-tools', { defaultValue: false });
}

export const useOpened = () => useBooleanState(true);

export function usePolling({ interval = 1000 }: { interval?: number }, wait: number) {
  useInterval(poll, SECOND);
  useInterval(poll, DEFAULT_MS);
  useInterval(poll, interval);
  useInterval(poll, wait);
}

export function Ticker({ children, interval }: { children: ReactNode; interval: number }) {
  useInterval(tick, interval);

  return <div>{children}</div>;
}

export function useQueue(options?: QueueOptions) {
  return useThrottle(add, 100, { edges: options?.edges });
}

export function useQueueWithout({ edges, ...rest }: QueueOptions) {
  return useThrottle(add, 100, { ...rest });
}

export function Segments() {
  const handleScroll = useThrottle((view: string, e: Event, count: number, { id }: Item) => {
    mark(view, (e.target as HTMLElement).scrollTop > 0, e.target === e.currentTarget, count);
  }, 100);

  return <div onScroll={e => handleScroll('all', e, 1)} />;
}

export function LoggingImpression({ timeThreshold = 500, ...rest }: AreaProps) {
  return <ImpressionArea timeThreshold={timeThreshold} {...rest} />;
}

export function useLoggingRef({ timeThreshold = 500, ...rest }: AreaProps) {
  return useImpressionRef({ timeThreshold, ...rest });
}

export function InView({ children, ...areaProps }: PropsWithChildren<AreaProps>) {
  return <ImpressionArea {...areaProps} onImpressionStart={show} />;
}

export function Once(props: AreaProps) {
  return <ImpressionArea {...props} />;
}

export function Reveal({ impressionOptions }: RevealProps) {
  return <ImpressionArea {...impressionOptions} />;
}

export function Seen(props: AreaProps) {
  return <ImpressionArea {...props} timeThreshold={1_000} />;
}

export function Pdf() {
  return <ImpressionArea {...stylex.props(styles.area)} />;
}

export function Box() {
  return createElement(ImpressionArea, { areaThreshold: 0.5, timeThreshold: 300 }, createElement(ImpressionArea, null), createElement(ImpressionArea));
}

const Trigger = styled(ImpressionArea)`
  height: 10px;
`;

export function List() {
  return <Trigger timeThreshold={100}>{items}</Trigger>;
}

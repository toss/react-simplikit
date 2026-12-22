import { createElement, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import styled from '@emotion/styled';
import { ImpressionArea, useBooleanState, useImpressionRef, useInterval, useStorageState, useThrottle } from 'react-simplikit';
import { SECOND } from '@libs/datetime';
import DEFAULT_MS from './delay';

const LEADING = ['leading' as const];

type AreaProps = ComponentProps<typeof ImpressionArea>;

interface BannerProps extends AreaProps {
  title: string;
}

type SlideProps = (BannerProps | { timeThreshold?: number }) & { index: number };
type RevealProps = { impressionOptions?: Pick<AreaProps, 'timeThreshold'> };

export function useDevTools() {
  const [value, { setValue, refresh }] = useStorageState<boolean>('dev-tools', { defaultValue: false });
  return [value, setValue, refresh] as const;
}

export const useOpened = () => {
  const [value, { setTrue, setFalse, toggle }] = useBooleanState(true);
  return [value, setTrue, setFalse, toggle] as const;
};

export function usePolling({ interval = 1000 }: { interval?: number }, wait: number) {
  useInterval({ onTick: poll, delayMs: SECOND });
  useInterval({ onTick: poll, delayMs: DEFAULT_MS });
  useInterval({ onTick: poll, delayMs: interval });
  useInterval({ onTick: poll, delayMs: wait });
}

export function Ticker({ children, interval }: { children: ReactNode; interval: number }) {
  useInterval({ onTick: tick, delayMs: interval });

  return <div>{children}</div>;
}

export function useQueue(options?: QueueOptions) {
  return useThrottle(add, 100, { leading: options?.edges?.includes('leading') ?? true, trailing: options?.edges?.includes('trailing') ?? true });
}

export function useLeadingQueue() {
  return useThrottle(add, 100, { leading: true, trailing: false });
}

export function useQueueWithout({ edges, ...rest }: QueueOptions) {
  return useThrottle(add, 100, { ...rest });
}

export function Segments() {
  const handleScroll = useThrottle((view: string, e: Pick<Event, 'target' | 'currentTarget'>, count: number, { id }: Item) => {
    mark(view, (e.target as HTMLElement).scrollTop > 0, e.target === e.currentTarget, count);
  }, 100);

  return <div onScroll={e => handleScroll('all', e, 1, item)} />;
}

export function LoggingImpression({ timeThreshold = 500, ...rest }: AreaProps) {
  return <ImpressionArea timeThresholdMs={timeThreshold} {...rest} />;
}

export function useLoggingRef({ timeThreshold = 500, ...rest }: AreaProps) {
  return useImpressionRef({ timeThresholdMs: timeThreshold, ...rest });
}

export function InView({ children, ...areaProps }: PropsWithChildren<AreaProps>) {
  return <ImpressionArea timeThresholdMs={areaProps.timeThreshold} {...areaProps} {...{ timeThreshold: undefined }} onImpressionStart={show} />;
}

export function Once(props: AreaProps) {
  return <ImpressionArea timeThresholdMs={props.timeThreshold} {...props} {...{ timeThreshold: undefined }} />;
}

export function Reveal({ impressionOptions }: RevealProps) {
  return <ImpressionArea timeThresholdMs={impressionOptions?.timeThreshold} {...impressionOptions} {...{ timeThreshold: undefined }} />;
}

export function Narrowed(props: Omit<AreaProps, 'timeThreshold'> & { timeThreshold?: number }) {
  return <ImpressionArea timeThresholdMs={props.timeThreshold} {...props} {...{ timeThreshold: undefined }} />;
}

export function Banner({ title, ...rest }: BannerProps) {
  return <ImpressionArea timeThresholdMs={rest.timeThreshold} {...rest} {...{ timeThreshold: undefined }} />;
}

export function Loose(rest: Partial<BannerProps> & Partial<AreaProps>) {
  return <ImpressionArea timeThresholdMs={rest.timeThreshold} {...rest} {...{ timeThreshold: undefined }} />;
}

export function Slide({ index, ...rest }: SlideProps) {
  return <ImpressionArea timeThresholdMs={rest.timeThreshold} {...rest} {...{ timeThreshold: undefined }} />;
}

export function Seen(props: AreaProps) {
  return <ImpressionArea {...props} timeThresholdMs={1_000} />;
}

export function Pdf() {
  return <ImpressionArea {...stylex.props(styles.area)} />;
}

export function Box() {
  return createElement(ImpressionArea, { areaThreshold: 0.5, timeThresholdMs: 300 }, createElement(ImpressionArea, null), createElement(ImpressionArea));
}

const Trigger = styled(ImpressionArea)`
  height: 10px;
`;

export function List() {
  return <Trigger timeThresholdMs={100}>{items}</Trigger>;
}

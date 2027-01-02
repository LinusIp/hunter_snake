/** The same thing on both sides of the head: on +x as it is made, and mirrored on -x. */
export const Both = ({ children }: { children: React.ReactNode }) => <>{[1, -1].map((s) => <group key={s} scale={[s, 1, 1]}>{children}</group>)}</>;

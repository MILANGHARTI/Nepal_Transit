import { Body, Container, EmptyState, LinkButton, Screen, Section } from "@/components/ui";

export default function NotFoundScreen() {
  return (
    <Screen>
      <Container>
        <Section>
          <EmptyState
            title="That stop is not on this route"
            body="The page may have moved, or the address may be incomplete."
            action={<LinkButton href="/explore">Browse routes</LinkButton>}
          />
          <Body muted>MGM is not an official transport-authority service.</Body>
        </Section>
      </Container>
    </Screen>
  );
}

import {
  SimpleGrid,
  Box,
  Stack,
  Button,
  Field,
  Fieldset,
  Input,
  Carousel,
  IconButton,
  CarouselItem,
  Text,
} from "@chakra-ui/react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

const motivationalQuotes = [
  {
    id: 1,
    quote: "''The way to get started is to quit talking and begin doing.''",
    author: "Walt Disney",
  },
  {
    id: 2,
    quote:
      "''The future belongs to those who believe in the beauty of their dreams.''",
    author: "Eleanor Roosevelt",
  },
  {
    id: 3,
    quote: "''It always seems impossible until it's done.''",
    author: "Nelson Mandela",
  },
  {
    id: 4,
    quote: "''Do one thing every day that scares you.''",
    author: "Eleanor Roosevelt",
  },
];

export default function AuthPage() {
  return (
    <SimpleGrid columns={2}>
      <Box className="h-screen flex justify-center items-center bg-onyx">
        <Fieldset.Root size="lg" maxW="md">
          <Stack>
            <Fieldset.Legend>Kirjaudu sisään</Fieldset.Legend>
            <Fieldset.HelperText>
              Syötä sähköpostiosoite ja salasana kirjautuaksesi sisään tai luo
              uusi käyttäjä.
            </Fieldset.HelperText>
          </Stack>

          <Fieldset.Content>
            <Field.Root>
              <Field.Label>Sähköpostiosoite</Field.Label>
              <Input name="email" type="email" />
            </Field.Root>

            <Field.Root>
              <Field.Label>Salasana</Field.Label>
              <Input name="password" type="password" />
            </Field.Root>
          </Fieldset.Content>

          <Button type="submit" alignSelf="flex-start">
            Kirjaudu
          </Button>
        </Fieldset.Root>
      </Box>
      <Box className="h-screen flex justify-center items-center bg-onyx">
        <Carousel.Root autoplay={true} slideCount={motivationalQuotes.length}>
          <Carousel.ItemGroup>
            {motivationalQuotes.map((item, index) => (
              <Carousel.Item key={item.id} index={index}>
                <Box>
                  <Text fontStyle="italic" className="text-center">
                    {item.quote}
                  </Text>
                  <Text color="fg.muted" className="text-center">
                    {item.author}
                  </Text>
                </Box>
              </Carousel.Item>
            ))}
          </Carousel.ItemGroup>

          <Carousel.Control justifyContent="center">
            <Carousel.PrevTrigger>
              <IconButton size="xs" variant="ghost">
                <LuChevronLeft />
              </IconButton>
            </Carousel.PrevTrigger>

            <Carousel.Indicators />

            <Carousel.NextTrigger asChild>
              <IconButton size="xs" variant="ghost">
                <LuChevronRight />
              </IconButton>
            </Carousel.NextTrigger>
          </Carousel.Control>
        </Carousel.Root>
      </Box>
    </SimpleGrid>
  );
}

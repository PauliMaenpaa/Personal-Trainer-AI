import { SimpleGrid, Box } from "@chakra-ui/react";

export default function App() {
  return (
    <SimpleGrid columns={2}>
      <Box className="h-screen bg-white"></Box>
      <Box className="h-screen bg-blue-950"></Box>
    </SimpleGrid>
  );
}

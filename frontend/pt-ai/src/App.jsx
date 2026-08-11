import { Routes, Route } from 'react-router-dom'
import { Box } from '@chakra-ui/react'

export default function App() {
    return (
        <Box minH="100vh">
            <Routes>
                <Route path="/" element={<div>Sivuston runko</div>} />
            </Routes>
        </Box>
    )
}
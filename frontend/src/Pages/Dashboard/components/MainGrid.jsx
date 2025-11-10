import * as React from 'react';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import PostPreviewCard from './PostPreviewCard.jsx';
import PostCardMUI from './postcard/PostCardMUI/PostCardMUI.jsx';

const posts = [
  {
    id: 1,
    title: 'EduVibe',
    description: 'A learning platform for students.',
  },
  {
    id: 2,
    title: 'GreenSmart',
    description: 'AI-powered sustainability solutions.',
  },
  {
    id: 3,
    title: 'TimiTech',
    description: 'Local innovators meet community.',
  },
  {
    id: 4,
    title: 'Urban Garden',
    description: 'Smart gardening in urban areas.',
  },
];

export default function MainGrid() {
  const [selectedPost, setSelectedPost] = React.useState(null);

  return (
      <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
        <Typography component="h2" variant="h5" sx={{ mb: 2 }}>
          Community Ideas
        </Typography>

        <Grid container spacing={2}>
          {posts.map((post) => (
              <Grid item key={post.id} xs={12} sm={6} md={3}>
                <PostPreviewCard
                    title={post.title}
                    description={post.description}
                    onClick={() => setSelectedPost(post)}
                />
              </Grid>
          ))}
        </Grid>

        {selectedPost && (
            <PostCardMUI
                onSubmit={() => {}}
                openOverride={true}
                presetData={selectedPost}
                onClose={() => setSelectedPost(null)}
            />
        )}
      </Box>
  );
}

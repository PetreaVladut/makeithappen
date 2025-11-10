import { Card, CardActionArea, CardContent, Typography } from '@mui/material';

const PostPreviewCard = ({ title, description, onClick }) => (
    <Card sx={{ width: '100%', height: 150 }}>
        <CardActionArea onClick={onClick} sx={{ height: '100%' }}>
            <CardContent>
                <Typography variant="h6" fontWeight="bold" noWrap>
                    {title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} noWrap>
                    {description}
                </Typography>
            </CardContent>
        </CardActionArea>
    </Card>
);

export default PostPreviewCard;

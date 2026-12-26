import { useState, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import { Link } from 'react-router-dom';

const SEEN_KEY = 'bethra_welcome_seen';

/**
 * One-time welcome modal for new visitors: explains Bethra is run by AI and
 * how ideas are handled (links to /privacy). Shown once (localStorage), prerender-safe
 * (localStorage is only read in an effect, so the dialog defaults closed).
 */
export default function WelcomeNotice() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(SEEN_KEY)) setOpen(true);
    } catch { /* localStorage unavailable — skip */ }
  }, []);

  function dismiss() {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
    setOpen(false);
    window.dispatchEvent(new Event('welcome-notice-dismissed'));
  }

  return (
    <Dialog
      open={open}
      onClose={dismiss}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          // Clip to the rounded corners but let the card scroll when it is
          // taller than the screen (small phones, iOS Safari toolbars), so the
          // dismiss button is always reachable.
          overflowX: 'hidden',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          display: 'block', // plain block so the header and text never shrink; the card scrolls instead
          m: { xs: 2, sm: 4 },
          width: { xs: 'calc(100% - 32px)', sm: 'calc(100% - 64px)' },
          maxHeight: { xs: 'calc(100% - 32px)', sm: 'calc(100% - 64px)' },
        },
      }}
    >
      {/* Header */}
      <Box sx={{ bgcolor: '#0F3D24', color: 'white', px: { xs: 3, sm: 4 }, pt: { xs: 3, sm: 4 }, pb: { xs: 2, sm: 3 }, textAlign: 'center' }}>
        <Box
          sx={{
            width: 56, height: 56, borderRadius: '50%',
            bgcolor: 'rgba(212,166,83,0.15)', color: '#D4A653',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', mb: 1.5,
          }}
        >
          <SmartToyOutlinedIcon sx={{ fontSize: 30 }} />
        </Box>
        <Typography variant="h6" fontWeight={800}>أدوات ذكية يدعمها فريق بشري</Typography>
        <Typography variant="body2" sx={{ color: 'rgba(247,243,236,0.7)', mt: 0.5 }}>
          أفكارك في أمان — ذكاءٌ يعمل من أجلك فقط.
        </Typography>
      </Box>

      {/* Body */}
      <Box sx={{ px: { xs: 3, sm: 4 }, pt: { xs: 2.5, sm: 3 }, pb: 0 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <LockOutlinedIcon sx={{ color: '#2A8A52', fontSize: 22, mt: 0.25, flexShrink: 0 }} />
            <Typography variant="body2" color="text.secondary">
              <strong>أفكارك ملكك.</strong> لا نبيع بياناتك، ولا نشاركها مع أي جهة لأغراض تسويقية. تُعالَج أفكارك بالذكاء الاصطناعي عبر مزوّدنا (Anthropic) لتقديم التحليل والتدريب فقط، ولا يطّلع فريق بذرة على محتواك إلا عند الحاجة لتقديم الدعم أو حماية المنصة.{' '}
              {/* The dialog is global, so close it when navigating away. */}
              <Typography component={Link} to="/privacy" onClick={dismiss} variant="body2" sx={{ color: 'primary.main', fontWeight: 600, textDecoration: 'none' }}>
                اقرأ سياسة الخصوصية
              </Typography>
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <MailOutlineIcon sx={{ color: '#A07830', fontSize: 22, mt: 0.25, flexShrink: 0 }} />
            <Typography variant="body2" color="text.secondary">
              تحتاج مساعدة من إنسان؟ <strong>راسلنا</strong> وسيساعدك فريقنا.
            </Typography>
          </Stack>
        </Stack>
      </Box>

      {/* Footer: sticks to the bottom of the card so it stays visible while the text scrolls */}
      <Box
        sx={{
          position: 'sticky', bottom: 0, bgcolor: 'background.paper',
          px: { xs: 3, sm: 4 }, pt: 2, pb: { xs: 2.5, sm: 3 },
        }}
      >
        <Button
          fullWidth
          variant="contained"
          onClick={dismiss}
          sx={{ bgcolor: '#D4A653', color: '#0F3D24', fontWeight: 700, py: 1.25, '&:hover': { bgcolor: '#E8C07A' } }}
        >
          فهمت — لنبدأ البناء
        </Button>
      </Box>
    </Dialog>
  );
}

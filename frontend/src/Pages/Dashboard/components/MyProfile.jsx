import * as React from "react";
import {
  Box,
  Typography,
  Stack,
  Card,
  Divider,
  TextField,
  Avatar,
  Breadcrumbs,
  Link,
  useTheme,
  CircularProgress,
  IconButton,
  Button,
  Snackbar,
  Alert,
  Autocomplete,
} from "@mui/material";

import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import EditIcon from "@mui/icons-material/Edit";
import SaveIcon from "@mui/icons-material/Save";
import CancelIcon from "@mui/icons-material/Cancel";
import SchoolIcon from "@mui/icons-material/School";
import axios from "axios";
import { BASE_URL } from "../../Auth/Utilities/contants.js";

// Phone prefixes list (same as in PhoneField)
const phonePrefixes = [
  { code: '+40', country: 'Romania', flag: '🇷🇴' },
  { code: '+373', country: 'Moldova', flag: '🇲🇩' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+39', country: 'Italy', flag: '🇮🇹' },
  { code: '+34', country: 'Spain', flag: '🇪🇸' },
  { code: '+31', country: 'Netherlands', flag: '🇳🇱' },
  { code: '+32', country: 'Belgium', flag: '🇧🇪' },
  { code: '+41', country: 'Switzerland', flag: '🇨🇭' },
  { code: '+43', country: 'Austria', flag: '🇦🇹' },
  { code: '+46', country: 'Sweden', flag: '🇸🇪' },
  { code: '+47', country: 'Norway', flag: '🇳🇴' },
  { code: '+45', country: 'Denmark', flag: '🇩🇰' },
  { code: '+358', country: 'Finland', flag: '🇫🇮' },
  { code: '+48', country: 'Poland', flag: '🇵🇱' },
  { code: '+36', country: 'Hungary', flag: '🇭🇺' },
  { code: '+420', country: 'Czech Republic', flag: '🇨🇿' },
  { code: '+421', country: 'Slovakia', flag: '🇸🇰' },
  { code: '+385', country: 'Croatia', flag: '🇭🇷' },
  { code: '+386', country: 'Slovenia', flag: '🇸🇮' },
  { code: '+359', country: 'Bulgaria', flag: '🇧🇬' },
  { code: '+30', country: 'Greece', flag: '🇬🇷' },
  { code: '+351', country: 'Portugal', flag: '🇵🇹' },
  { code: '+353', country: 'Ireland', flag: '🇮🇪' },
  { code: '+7', country: 'Russia/Kazakhstan', flag: '🇷🇺' },
  { code: '+90', country: 'Turkey', flag: '🇹🇷' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
  { code: '+52', country: 'Mexico', flag: '🇲🇽' },
  { code: '+54', country: 'Argentina', flag: '🇦🇷' },
  { code: '+93', country: 'Afghanistan', flag: '🇦🇫' },
  { code: '+355', country: 'Albania', flag: '🇦🇱' },
  { code: '+213', country: 'Algeria', flag: '🇩🇿' },
  { code: '+376', country: 'Andorra', flag: '🇦🇩' },
  { code: '+244', country: 'Angola', flag: '🇦🇴' },
  { code: '+1-264', country: 'Anguilla', flag: '🇦🇮' },
  { code: '+1-268', country: 'Antigua and Barbuda', flag: '🇦🇬' },
  { code: '+374', country: 'Armenia', flag: '🇦🇲' },
  { code: '+297', country: 'Aruba', flag: '🇦🇼' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+994', country: 'Azerbaijan', flag: '🇦🇿' },
  { code: '+1-242', country: 'Bahamas', flag: '🇧🇸' },
  { code: '+973', country: 'Bahrain', flag: '🇧🇭' },
  { code: '+880', country: 'Bangladesh', flag: '🇧🇩' },
  { code: '+1-246', country: 'Barbados', flag: '🇧🇧' },
  { code: '+375', country: 'Belarus', flag: '🇧🇾' },
  { code: '+501', country: 'Belize', flag: '🇧🇿' },
  { code: '+229', country: 'Benin', flag: '🇧🇯' },
  { code: '+975', country: 'Bhutan', flag: '🇧🇹' },
  { code: '+591', country: 'Bolivia', flag: '🇧🇴' },
  { code: '+387', country: 'Bosnia and Herzegovina', flag: '🇧🇦' },
  { code: '+267', country: 'Botswana', flag: '🇧🇼' },
  { code: '+673', country: 'Brunei', flag: '🇧🇳' },
  { code: '+226', country: 'Burkina Faso', flag: '🇧🇫' },
  { code: '+257', country: 'Burundi', flag: '🇧🇮' },
  { code: '+238', country: 'Cabo Verde', flag: '🇨🇻' },
  { code: '+855', country: 'Cambodia', flag: '🇰🇭' },
  { code: '+237', country: 'Cameroon', flag: '🇨🇲' },
  { code: '+236', country: 'Central African Republic', flag: '🇨🇫' },
  { code: '+235', country: 'Chad', flag: '🇹🇩' },
  { code: '+56', country: 'Chile', flag: '🇨🇱' },
  { code: '+57', country: 'Colombia', flag: '🇨🇴' },
  { code: '+269', country: 'Comoros', flag: '🇰🇲' },
  { code: '+242', country: 'Congo (Republic)', flag: '🇨🇬' },
  { code: '+243', country: 'Congo (DRC)', flag: '🇨🇩' },
  { code: '+506', country: 'Costa Rica', flag: '🇨🇷' },
  { code: '+53', country: 'Cuba', flag: '🇨🇺' },
  { code: '+357', country: 'Cyprus', flag: '🇨🇾' },
  { code: '+253', country: 'Djibouti', flag: '🇩🇯' },
  { code: '+1-767', country: 'Dominica', flag: '🇩🇲' },
  { code: '+1-809', country: 'Dominican Republic', flag: '🇩🇴' },
  { code: '+593', country: 'Ecuador', flag: '🇪🇨' },
  { code: '+20', country: 'Egypt', flag: '🇪🇬' },
  { code: '+503', country: 'El Salvador', flag: '🇸🇻' },
  { code: '+240', country: 'Equatorial Guinea', flag: '🇬🇶' },
  { code: '+291', country: 'Eritrea', flag: '🇪🇷' },
  { code: '+372', country: 'Estonia', flag: '🇪🇪' },
  { code: '+268', country: 'Eswatini', flag: '🇸🇿' },
  { code: '+251', country: 'Ethiopia', flag: '🇪🇹' },
  { code: '+679', country: 'Fiji', flag: '🇫🇯' },
  { code: '+500', country: 'Falkland Islands', flag: '🇫🇰' },
  { code: '+298', country: 'Faroe Islands', flag: '🇫🇴' },
  { code: '+691', country: 'Micronesia', flag: '🇫🇲' },
  { code: '+241', country: 'Gabon', flag: '🇬🇦' },
  { code: '+220', country: 'Gambia', flag: '🇬🇲' },
  { code: '+995', country: 'Georgia', flag: '🇬🇪' },
  { code: '+233', country: 'Ghana', flag: '🇬🇭' },
  { code: '+350', country: 'Gibraltar', flag: '🇬🇮' },
  { code: '+1-473', country: 'Grenada', flag: '🇬🇩' },
  { code: '+502', country: 'Guatemala', flag: '🇬🇹' },
  { code: '+224', country: 'Guinea', flag: '🇬🇳' },
  { code: '+245', country: 'Guinea-Bissau', flag: '🇬🇼' },
  { code: '+592', country: 'Guyana', flag: '🇬🇾' },
  { code: '+509', country: 'Haiti', flag: '🇭🇹' },
  { code: '+504', country: 'Honduras', flag: '🇭🇳' },
  { code: '+852', country: 'Hong Kong', flag: '🇭🇰' },
  { code: '+354', country: 'Iceland', flag: '🇮🇸' },
  { code: '+62', country: 'Indonesia', flag: '🇮🇩' },
  { code: '+98', country: 'Iran', flag: '🇮🇷' },
  { code: '+964', country: 'Iraq', flag: '🇮🇶' },
  { code: '+972', country: 'Israel', flag: '🇮🇱' },
  { code: '+1-876', country: 'Jamaica', flag: '🇯🇲' },
  { code: '+962', country: 'Jordan', flag: '🇯🇴' },
  { code: '+254', country: 'Kenya', flag: '🇰🇪' },
  { code: '+686', country: 'Kiribati', flag: '🇰🇮' },
  { code: '+965', country: 'Kuwait', flag: '🇰🇼' },
  { code: '+996', country: 'Kyrgyzstan', flag: '🇰🇬' },
  { code: '+856', country: 'Laos', flag: '🇱🇦' },
  { code: '+371', country: 'Latvia', flag: '🇱🇻' },
  { code: '+961', country: 'Lebanon', flag: '🇱🇧' },
  { code: '+266', country: 'Lesotho', flag: '🇱🇸' },
  { code: '+231', country: 'Liberia', flag: '🇱🇷' },
  { code: '+218', country: 'Libya', flag: '🇱🇾' },
  { code: '+423', country: 'Liechtenstein', flag: '🇱🇮' },
  { code: '+370', country: 'Lithuania', flag: '🇱🇹' },
  { code: '+352', country: 'Luxembourg', flag: '🇱🇺' },
  { code: '+853', country: 'Macau', flag: '🇲🇴' },
  { code: '+261', country: 'Madagascar', flag: '🇲🇬' },
  { code: '+265', country: 'Malawi', flag: '🇲🇼' },
  { code: '+60', country: 'Malaysia', flag: '🇲🇾' },
  { code: '+960', country: 'Maldives', flag: '🇲🇻' },
  { code: '+223', country: 'Mali', flag: '🇲🇱' },
  { code: '+356', country: 'Malta', flag: '🇲🇹' },
  { code: '+692', country: 'Marshall Islands', flag: '🇲🇭' },
  { code: '+222', country: 'Mauritania', flag: '🇲🇷' },
  { code: '+230', country: 'Mauritius', flag: '🇲🇺' },
  { code: '+52', country: 'Mexico', flag: '🇲🇽' },
  { code: '+377', country: 'Monaco', flag: '🇲🇨' },
  { code: '+976', country: 'Mongolia', flag: '🇲🇳' },
  { code: '+382', country: 'Montenegro', flag: '🇲🇪' },
  { code: '+212', country: 'Morocco', flag: '🇲🇦' },
  { code: '+258', country: 'Mozambique', flag: '🇲🇿' },
  { code: '+95', country: 'Myanmar', flag: '🇲🇲' },
  { code: '+264', country: 'Namibia', flag: '🇳🇦' },
  { code: '+674', country: 'Nauru', flag: '🇳🇷' },
  { code: '+977', country: 'Nepal', flag: '🇳🇵' },
  { code: '+64', country: 'New Zealand', flag: '🇳🇿' },
  { code: '+505', country: 'Nicaragua', flag: '🇳🇮' },
  { code: '+227', country: 'Niger', flag: '🇳🇪' },
  { code: '+234', country: 'Nigeria', flag: '🇳🇬' },
  { code: '+850', country: 'North Korea', flag: '🇰🇵' },
  { code: '+389', country: 'North Macedonia', flag: '🇲🇰' },
  { code: '+968', country: 'Oman', flag: '🇴🇲' },
  { code: '+92', country: 'Pakistan', flag: '🇵🇰' },
  { code: '+680', country: 'Palau', flag: '🇵🇼' },
  { code: '+970', country: 'Palestine', flag: '🇵🇸' },
  { code: '+507', country: 'Panama', flag: '🇵🇦' },
  { code: '+675', country: 'Papua New Guinea', flag: '🇵🇬' },
  { code: '+595', country: 'Paraguay', flag: '🇵🇾' },
  { code: '+51', country: 'Peru', flag: '🇵🇪' },
  { code: '+63', country: 'Philippines', flag: '🇵🇭' },
  { code: '+974', country: 'Qatar', flag: '🇶🇦' },
  { code: '+250', country: 'Rwanda', flag: '🇷🇼' },
  { code: '+1-869', country: 'Saint Kitts & Nevis', flag: '🇰🇳' },
  { code: '+1-758', country: 'Saint Lucia', flag: '🇱🇨' },
  { code: '+1-784', country: 'Saint Vincent & the Grenadines', flag: '🇻🇨' },
  { code: '+685', country: 'Samoa', flag: '🇼🇸' },
  { code: '+378', country: 'San Marino', flag: '🇸🇲' },
  { code: '+239', country: 'São Tomé & Príncipe', flag: '🇸🇹' },
  { code: '+966', country: 'Saudi Arabia', flag: '🇸🇦' },
  { code: '+221', country: 'Senegal', flag: '🇸🇳' },
  { code: '+381', country: 'Serbia', flag: '🇷🇸' },
  { code: '+248', country: 'Seychelles', flag: '🇸🇨' },
  { code: '+232', country: 'Sierra Leone', flag: '🇸🇱' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+677', country: 'Solomon Islands', flag: '🇸🇧' },
  { code: '+252', country: 'Somalia', flag: '🇸🇴' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+211', country: 'South Sudan', flag: '🇸🇸' },
  { code: '+94', country: 'Sri Lanka', flag: '🇱🇰' },
  { code: '+249', country: 'Sudan', flag: '🇸🇩' },
  { code: '+597', country: 'Suriname', flag: '🇸🇷' },
  { code: '+963', country: 'Syria', flag: '🇸🇾' },
  { code: '+886', country: 'Taiwan', flag: '🇹🇼' },
  { code: '+992', country: 'Tajikistan', flag: '🇹🇯' },
  { code: '+255', country: 'Tanzania', flag: '🇹🇿' },
  { code: '+66', country: 'Thailand', flag: '🇹🇭' },
  { code: '+670', country: 'Timor-Leste', flag: '🇹🇱' },
  { code: '+228', country: 'Togo', flag: '🇹🇬' },
  { code: '+676', country: 'Tonga', flag: '🇹🇴' },
  { code: '+1-868', country: 'Trinidad & Tobago', flag: '🇹🇹' },
  { code: '+216', country: 'Tunisia', flag: '🇹🇳' },
  { code: '+993', country: 'Turkmenistan', flag: '🇹🇲' },
  { code: '+688', country: 'Tuvalu', flag: '🇹🇻' },
  { code: '+256', country: 'Uganda', flag: '🇺🇬' },
  { code: '+380', country: 'Ukraine', flag: '🇺🇦' },
  { code: '+971', country: 'United Arab Emirates', flag: '🇦🇪' },
  { code: '+598', country: 'Uruguay', flag: '🇺🇾' },
  { code: '+1', country: 'United States/Canada', flag: '🇺🇸' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+998', country: 'Uzbekistan', flag: '🇺🇿' },
  { code: '+678', country: 'Vanuatu', flag: '🇻🇺' },
  { code: '+379', country: 'Vatican City', flag: '🇻🇦' },
  { code: '+58', country: 'Venezuela', flag: '🇻🇪' },
  { code: '+84', country: 'Vietnam', flag: '🇻🇳' },
  { code: '+967', country: 'Yemen', flag: '🇾🇪' },
  { code: '+260', country: 'Zambia', flag: '🇿🇲' },
  { code: '+263', country: 'Zimbabwe', flag: '🇿🇼' },
];

function PhoneFieldProfile({ value, onChange, disabled }) {
  const defaultPrefix = phonePrefixes.find(p => p.code === '+40') || phonePrefixes[0];
  
  // Parse phone value to extract prefix and number
  const parsePhoneValue = React.useCallback((phoneValue) => {
    if (!phoneValue || phoneValue === '') {
      return { prefix: defaultPrefix, number: '' };
    }
    
    // Sort prefixes by length (longest first) to match correctly
    const sortedPrefixes = [...phonePrefixes].sort((a, b) => b.code.length - a.code.length);
    
    // Try to find matching prefix
    const found = sortedPrefixes.find(p => phoneValue.startsWith(p.code));
    if (found) {
      return { prefix: found, number: phoneValue.replace(found.code, '') };
    }
    
    // If no prefix found, check if it starts with +
    if (phoneValue.startsWith('+')) {
      // Try to extract prefix manually (1-4 digits after +)
      const match = phoneValue.match(/^(\+\d{1,4})/);
      if (match) {
        const customPrefix = { code: match[1], country: 'Custom', flag: '🌐' };
        return { prefix: customPrefix, number: phoneValue.replace(match[1], '') };
      }
    }
    
    return { prefix: defaultPrefix, number: phoneValue };
  }, [defaultPrefix]);

  const [prefixValue, setPrefixValue] = React.useState(() => {
    return parsePhoneValue(value).prefix;
  });
  const [phoneNumber, setPhoneNumber] = React.useState(() => {
    return parsePhoneValue(value).number;
  });
  
  const lastPropValue = React.useRef(value);
  const skipNextUpdate = React.useRef(false);

  // Update local state when value prop changes externally
  React.useEffect(() => {
    if (value !== lastPropValue.current && !skipNextUpdate.current) {
      const parsed = parsePhoneValue(value);
      setPrefixValue(parsed.prefix);
      setPhoneNumber(parsed.number);
      lastPropValue.current = value;
    }
    skipNextUpdate.current = false;
  }, [value, parsePhoneValue]);

  // Send update to parent when local state changes
  React.useEffect(() => {
    let newValue = '';
    if (prefixValue && phoneNumber) {
      newValue = `${prefixValue.code}${phoneNumber}`;
    } else if (phoneNumber) {
      newValue = phoneNumber;
    }
    
    // Only update if value actually changed and is not empty
    if (newValue && newValue !== lastPropValue.current) {
      skipNextUpdate.current = true;
      lastPropValue.current = newValue;
      onChange(newValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefixValue, phoneNumber]);

  return (
    <Stack direction="row" spacing={1}>
      <Autocomplete
        value={prefixValue}
        onChange={(event, newValue) => {
          if (newValue) {
            setPrefixValue(newValue);
          }
        }}
        onInputChange={(event, newInputValue) => {
          if (newInputValue && newInputValue.startsWith('+')) {
            const found = phonePrefixes.find(p => p.code === newInputValue);
            if (found) {
              setPrefixValue(found);
            } else {
              setPrefixValue({ code: newInputValue, country: 'Custom', flag: '🌐' });
            }
          }
        }}
        options={phonePrefixes}
        getOptionLabel={(option) => typeof option === 'string' ? option : `${option.flag} ${option.code} - ${option.country}`}
        isOptionEqualToValue={(option, value) => option.code === value.code}
        freeSolo
        disabled={disabled}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder="+40"
            sx={{ minWidth: 180 }}
            size="small"
          />
        )}
        renderOption={(props, option) => (
          <Box component="li" {...props}>
            {option.flag} {option.code} - {option.country}
          </Box>
        )}
      />
      <TextField
        fullWidth
        size="small"
        value={phoneNumber}
        onChange={e => {
          const val = e.target.value.replace(/\D/g, '');
          setPhoneNumber(val);
        }}
        disabled={disabled}
        placeholder="741234567"
        inputProps={{ maxLength: 15 }}
      />
    </Stack>
  );
}

export default function ProfilePage() {
  const theme = useTheme();
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);
  const [isEditing, setIsEditing] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState({ open: false, message: "", severity: "success" });
  const [editedData, setEditedData] = React.useState({
    faculty: "",
    university: "",
    phone: "",
    position: "",
  });
  const [profileData, setProfileData] = React.useState({
    first_name: "",
    last_name: "",
    email: "",
    username: "",
    faculty: "",
    university: "",
    phone: "",
    position: "",
    study_type: "",
    study_program: "",
    specialization: "",
    study_year: "",
  });
  const [cvFile, setCvFile] = React.useState(null);
  const [cvUrl, setCvUrl] = React.useState(null);


  const canEdit = !profileData.username?.endsWith("_euvt");

  const handleEdit = () => {
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
      phone: profileData.phone || "",
      position: profileData.position || "",
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedData({
      faculty: profileData.faculty || "",
      university: profileData.university || "",
      phone: profileData.phone || "",
      position: profileData.position || "",
    });
  };

  const handleSave = async () => {
    try {
      const response = await axios.patch(
        "/api/auth/me/",
        {
          faculty: editedData.faculty,
          university: editedData.university,
          phone: editedData.phone,
          position: editedData.position,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
            "Content-Type": "application/json",
          },
        }
      );
      setProfileData(prev => ({
        ...prev,
        faculty: editedData.faculty,
        university: editedData.university,
        phone: editedData.phone,
        position: editedData.position,
      }));
      setIsEditing(false);
      setSaveStatus({
        open: true,
        message: "Profile updated successfully!",
        severity: "success"
      });
    } catch (err) {
      console.error("Failed to update profile:", err);
      setSaveStatus({
        open: true,
        message: "Failed to update profile. Please try again.",
        severity: "error"
      });
    }
  };

  const handleCVUpload = async () => {
    if (!cvFile) return;

    const formData = new FormData();
    formData.append("cv", cvFile);

    try {
      const res = await axios.post("/api/auth/upload-cv/", formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          "Content-Type": "multipart/form-data",
        },
      });

      setCvUrl(res.data.cv_url);
      setCvFile(null);

      setSaveStatus({
        open: true,
        message: "CV uploaded successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Upload error", err);
      setSaveStatus({
        open: true,
        message: "Failed to upload CV",
        severity: "error",
      });
    }
  };


  const handleCloseSnackbar = () => {
    setSaveStatus(prev => ({ ...prev, open: false }));
  };

  React.useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await axios.get("/api/auth/me/", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        setProfileData(response.data);
        setEditedData({
          faculty: response.data.faculty || "",
          university: response.data.university || "",
          phone: response.data.phone || "",
          position: response.data.position || "",
        });
        setCvUrl(response.data.cv_url || null);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load profile data:", err);
        setError("Failed to load profile data");
        setLoading(false);
      }
    };

    fetchProfileData();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        flex: 1,
        width: '100%',
        px: { xs: 2, md: 6 },
        py: 3,
      }}>
      <Typography variant="h4" sx={{ mt: 2, mb: 3, color: 'text.primary' }}>
        My Profile
      </Typography>

      <Stack
        spacing={4}
        sx={{
          width: '100%',
          maxWidth: { xs: '100%', sm: '800px' },
          mt: 4,
          mx: 'auto',
        }}>
        <Card
          sx={{
            p: { xs: 2, sm: 3 },
            transition: 'all 0.3s ease',
            '&:hover': { boxShadow: theme.shadows[8] },
            bgcolor:
              theme.palette.mode === 'dark'
                ? 'background.paper'
                : 'background.default',
          }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            mb={2}
          >
            <Typography variant="h6" color="text.primary">
              Personal Info
            </Typography>
            {canEdit && (
              <IconButton
                onClick={isEditing ? handleSave : handleEdit}
                color={isEditing ? 'success' : 'primary'}>
                {isEditing ? <SaveIcon /> : <EditIcon />}
              </IconButton>
            )}
          </Stack>
          <Divider sx={{ mb: 3 }} />

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={3}
            alignItems="flex-start"
          >
            <Box>
              <Avatar
                sx={{
                  width: { xs: 80, md: 120 },
                  height: { xs: 80, md: 120 },
                  fontSize: { xs: '2rem', md: '3rem' },
                  bgcolor: theme.palette.primary.main,
                }}>
                {profileData.first_name?.[0]}
                {profileData.last_name?.[0]}
              </Avatar>
            </Box>

            <Stack spacing={3} flexGrow={1}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                width="100%"
              >
                <TextField
                  label="First Name"
                  fullWidth
                  size="small"
                  value={profileData.first_name}
                  disabled
                />
                <TextField
                  label="Last Name"
                  fullWidth
                  size="small"
                  value={profileData.last_name}
                  disabled
                />
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Username"
                  fullWidth
                  size="small"
                  value={profileData.username}
                  disabled
                />
                <TextField
                  label="Email"
                  fullWidth
                  size="small"
                  value={profileData.email}
                  disabled
                  InputProps={{ startAdornment: <EmailRoundedIcon sx={{ mr: 1 }} /> }}
                />
              </Stack>

              {/* For non e-UVT users: Institution and Faculty on same row */}
              {!(profileData.study_type || profileData.study_program || profileData.specialization || profileData.study_year) ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Institution/Company"
                    fullWidth
                    size="small"
                    value={
                      isEditing ? editedData.university : profileData.university
                    }
                    onChange={e =>
                      setEditedData(prev => ({ ...prev, university: e.target.value }))
                    }
                    disabled={!isEditing}
                  />
                  <TextField
                    label="Faculty"
                    fullWidth
                    size="small"
                    value={isEditing ? editedData.faculty : profileData.faculty}
                    onChange={e =>
                      setEditedData(prev => ({ ...prev, faculty: e.target.value }))
                    }
                    disabled={!isEditing}
                  />
                </Stack>
              ) : (
                <TextField
                  label="Institution/Company"
                  fullWidth
                  size="small"
                  value={
                    isEditing ? editedData.university : profileData.university
                  }
                  onChange={e =>
                    setEditedData(prev => ({ ...prev, university: e.target.value }))
                  }
                  disabled={!isEditing}
                />
              )}

              <Box sx={{ mb: 2 }}>
                <Typography variant="caption" sx={{ mb: 0.5, display: 'block' }}>
                  Phone Number
                </Typography>
                <PhoneFieldProfile
                  value={isEditing ? editedData.phone : profileData.phone}
                  onChange={(value) => setEditedData(prev => ({ ...prev, phone: value }))}
                  disabled={!isEditing}
                />
              </Box>

              <TextField
                label="Position"
                fullWidth
                size="small"
                value={isEditing ? editedData.position : profileData.position}
                onChange={e =>
                  setEditedData(prev => ({ ...prev, position: e.target.value }))
                }
                disabled={!isEditing}
                placeholder="e.g., Software Engineer, Student, Manager, etc."
                sx={{ mb: 2 }}
              />

              {/* Academic Information (e-UVT students only) */}
              {(profileData.faculty || profileData.study_type || profileData.study_program || profileData.specialization || profileData.study_year) && (
                <Box
                  sx={{
                    mb: 3,
                    p: 2.5,
                    borderRadius: 3,
                    background: theme.palette.mode === 'dark' 
                      ? 'linear-gradient(135deg, rgba(25, 118, 210, 0.15) 0%, rgba(156, 39, 176, 0.1) 100%)'
                      : 'linear-gradient(135deg, rgba(25, 118, 210, 0.08) 0%, rgba(156, 39, 176, 0.05) 100%)',
                    border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(25, 118, 210, 0.3)' : 'rgba(25, 118, 210, 0.2)'}`,
                    backdropFilter: 'blur(10px)',
                  }}
                >
                  <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(135deg, #1976d2 0%, #9c27b0 100%)',
                      }}
                    >
                      <SchoolIcon sx={{ fontSize: '1.1rem', color: '#fff' }} />
                    </Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      Academic Information
                    </Typography>
                    <Box
                      sx={{
                        px: 1,
                        py: 0.25,
                        borderRadius: 1,
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 200, 83, 0.2)' : 'rgba(0, 200, 83, 0.1)',
                        border: '1px solid rgba(0, 200, 83, 0.3)',
                      }}
                    >
                      <Typography variant="caption" sx={{ color: '#00c853', fontWeight: 600, fontSize: '0.65rem' }}>
                        e-UVT
                      </Typography>
                    </Box>
                  </Stack>
                  
                  <Stack spacing={1.5}>
                    {profileData.study_year && (
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Box
                          sx={{
                            minWidth: 44,
                            height: 44,
                            borderRadius: 2,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
                            boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                          }}
                        >
                          <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: '1.1rem' }}>
                            {profileData.study_year}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                            YEAR
                          </Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
                            {profileData.study_type || 'University Studies'}
                          </Typography>
                        </Box>
                      </Stack>
                    )}
                    
                    {profileData.faculty && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Faculty
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.faculty}
                        </Typography>
                      </Box>
                    )}
                    
                    {profileData.study_program && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Program
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.study_program}
                        </Typography>
                      </Box>
                    )}
                    
                    {profileData.specialization && (
                      <Box sx={{ 
                        p: 1.5, 
                        borderRadius: 2, 
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)'}`,
                      }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          Specialization
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                          {profileData.specialization}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>
              )}

              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                sx={{ mt: 3 }}
              >
                <Typography variant="subtitle1" sx={{ minWidth: 100 }}>
                  Upload CV
                </Typography>
                <input
                  type="file"
                  accept="application/pdf"
                  id="cv-upload"
                  style={{ display: 'none' }}
                  onChange={e => setCvFile(e.target.files[0])}
                />
                <label htmlFor="cv-upload">
                  <Button variant="outlined" component="span">
                    Choose File
                  </Button>
                </label>
                {cvFile && (
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleCVUpload}
                  >
                    Upload
                  </Button>
                )}
              </Stack>

              {cvUrl && (
                <Card
                  variant="outlined"
                  sx={{
                    mt: 2,
                    p: 2,
                    bgcolor:
                      theme.palette.mode === 'dark'
                        ? 'background.paper'
                        : 'grey.50',
                    borderLeft: `6px solid ${theme.palette.primary.main}`,
                  }}>
                  <Typography variant="subtitle2" gutterBottom>
                    CV Uploaded
                  </Typography>
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: theme.palette.primary.main,
                      textDecoration: 'underline',
                    }}>
                    View your uploaded CV
                  </a>
                </Card>
              )}

              {isEditing && (
                <Stack
                  direction="row"
                  spacing={2}
                  justifyContent="flex-end"
                  sx={{ mt: 2 }}
                >
                  <Button
                    variant="outlined"
                    onClick={handleCancel}
                    startIcon={<CancelIcon />}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    startIcon={<SaveIcon />}
                    color="success"
                  >
                    Save Changes
                  </Button>
                </Stack>
              )}
            </Stack>
          </Stack>
        </Card>
      </Stack>

      <Snackbar
        open={saveStatus.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={saveStatus.severity}
          sx={{ width: '100%' }}
        >
          {saveStatus.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

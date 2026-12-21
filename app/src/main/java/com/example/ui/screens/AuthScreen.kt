package com.example.ui.screens

import android.net.Uri
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.DirectionsBike
import androidx.compose.material.icons.filled.ElectricRickshaw
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material.icons.filled.School
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.example.R
import com.example.data.local.CampusSeedData
import com.example.data.model.UserRole
import com.example.data.model.VehicleType
import com.example.ui.components.AnimatedDotsLoader
import com.example.ui.theme.ObsidianBlack
import com.example.ui.theme.PureWhite
import com.example.ui.theme.SoftLavender

@Composable
fun AuthScreen(
    superAdminCount: Int,
    isBusy: Boolean,
    onLogin: (phone: String, password: String) -> Unit,
    onSignUp: (
        fullName: String,
        phone: String,
        emailOptional: String?,
        password: String,
        role: UserRole,
        university: String,
        studentIdNumber: String?,
        vehicleType: VehicleType?,
        plateNumber: String?,
        idCardUri: Uri?,
        profilePhotoUri: Uri?
    ) -> Unit,
    onClaimSuperAdmin: (fullName: String, phone: String, emailOptional: String?, password: String) -> Unit,
    initialSignUpMode: Boolean = false,
    darkMode: Boolean = true,
    onToggleDarkMode: (() -> Unit)? = null,
    onBackToWelcome: (() -> Unit)? = null
) {
    if (onBackToWelcome != null) {
        BackHandler(onBack = onBackToWelcome)
    }
    var selectedRole by remember { mutableStateOf(UserRole.RIDER) }
    var isSignUpMode by remember(initialSignUpMode) { mutableStateOf(initialSignUpMode) }

    var phone by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var passwordVisible by remember { mutableStateOf(false) }

    var fullName by remember { mutableStateOf("") }
    var emailOptional by remember { mutableStateOf("") }
    var studentIdNumber by remember { mutableStateOf("") }
    var selectedUniversity by remember { mutableStateOf(CampusSeedData.nigerianPrivateUniversities.first()) }
    var showUniversityDialog by remember { mutableStateOf(false) }

    var vehicleType by remember { mutableStateOf(VehicleType.KEKE) }
    var plateNumber by remember { mutableStateOf("") }

    var pickedAvatarUri by remember { mutableStateOf<Uri?>(null) }
    var pickedIdUri by remember { mutableStateOf<Uri?>(null) }

    val avatarPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) pickedAvatarUri = uri
    }
    val idPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) pickedIdUri = uri
    }

    var showInitialAdminSetup by remember { mutableStateOf(false) }
    val isFirstAdminClaim = showInitialAdminSetup && superAdminCount == 0

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 560.dp)
                    .padding(horizontal = 20.dp, vertical = 14.dp)
            ) {
                // Hero Campus Banner
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(148.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.img_campus_hero_1797859431607),
                        contentDescription = stringResource(R.string.cd_campus_hero),
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize()
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(
                                        ObsidianBlack.copy(alpha = 0.2f),
                                        ObsidianBlack.copy(alpha = 0.88f)
                                    )
                                )
                            )
                    )
                    if (onBackToWelcome != null) {
                        IconButton(
                            onClick = onBackToWelcome,
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(8.dp)
                                .clip(CircleShape)
                                .background(ObsidianBlack.copy(alpha = 0.62f))
                                .testTag("auth_back_to_welcome_button")
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = stringResource(R.string.cd_back),
                                tint = PureWhite
                            )
                        }
                    }
                    if (onToggleDarkMode != null) {
                        IconButton(
                            onClick = onToggleDarkMode,
                            modifier = Modifier
                                .align(Alignment.TopEnd)
                                .padding(8.dp)
                                .clip(CircleShape)
                                .background(ObsidianBlack.copy(alpha = 0.62f))
                                .testTag("auth_theme_toggle")
                        ) {
                            Icon(
                                imageVector = if (darkMode) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                                contentDescription = if (darkMode) "Switch to light mode" else "Switch to dark mode",
                                tint = PureWhite,
                                modifier = Modifier.size(20.dp)
                            )
                        }
                    }
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.ic_campus_rider_logo_1797859429221),
                            contentDescription = stringResource(R.string.cd_app_logo),
                            modifier = Modifier
                                .size(48.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .border(1.5.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(12.dp))
                        )
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(
                                text = "Campus Rider",
                                style = MaterialTheme.typography.headlineLarge,
                                color = PureWhite
                            )
                            Text(
                                text = stringResource(R.string.app_tagline),
                                style = MaterialTheme.typography.labelSmall,
                                color = SoftLavender
                            )
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))

                // Role selector strip (Rider / Driver only — Admins sign in using either tab)
                if (!isFirstAdminClaim) {
                    val visibleRoles = remember { listOf(UserRole.RIDER, UserRole.DRIVER) }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(MaterialTheme.colorScheme.surfaceContainer)
                            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(14.dp))
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        visibleRoles.forEach { role ->
                            val active = selectedRole == role
                            Surface(
                                color = if (active) MaterialTheme.colorScheme.primary else Color.Transparent,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp)
                                    .clickable { selectedRole = role }
                                    .testTag("role_tab_${role.name.lowercase()}")
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.Center
                                ) {
                                    Icon(
                                        imageVector = when (role) {
                                            UserRole.RIDER -> Icons.Filled.Person
                                            UserRole.DRIVER -> Icons.Filled.ElectricRickshaw
                                            UserRole.ADMIN -> Icons.Filled.Person
                                        },
                                        contentDescription = null,
                                        tint = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Spacer(Modifier.width(5.dp))
                                    Text(
                                        text = role.label,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = if (active) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurfaceVariant,
                                        maxLines = 1
                                    )
                                }
                            }
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                }

                // Auth Form Card
                Surface(
                    color = MaterialTheme.colorScheme.surfaceContainer,
                    shape = RoundedCornerShape(20.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(20.dp))
                ) {
                    Column(modifier = Modifier.padding(18.dp)) {
                        if (!isFirstAdminClaim) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                ModeTogglePill(
                                    label = stringResource(R.string.auth_login_tab),
                                    selected = !isSignUpMode,
                                    onClick = { isSignUpMode = false },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("auth_mode_login")
                                )
                                ModeTogglePill(
                                    label = stringResource(R.string.auth_signup_tab),
                                    selected = isSignUpMode,
                                    onClick = { isSignUpMode = true },
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("auth_mode_signup")
                                )
                            }
                        } else {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Initial Setup",
                                    style = MaterialTheme.typography.titleLarge
                                )
                                TextButton(
                                    onClick = { showInitialAdminSetup = false },
                                    modifier = Modifier.heightIn(min = 48.dp)
                                ) {
                                    Text("Back to Sign In", color = MaterialTheme.colorScheme.primary)
                                }
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = "Create the primary administrator account for this device. Once created, sign in normally using either the Rider or Driver tab.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        Spacer(Modifier.height(14.dp))

                        // Full Name (Signup or First Admin Claim)
                        AnimatedVisibility(visible = isSignUpMode || isFirstAdminClaim) {
                            Column {
                                if (isSignUpMode) {
                                    // Optional Profile Photo Picker row
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .size(58.dp)
                                                .clip(CircleShape)
                                                .border(2.dp, MaterialTheme.colorScheme.primary, CircleShape)
                                                .background(MaterialTheme.colorScheme.surfaceContainerHigh)
                                                .clickable {
                                                    avatarPicker.launch(
                                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                                    )
                                                }
                                                .testTag("signup_avatar_picker"),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            if (pickedAvatarUri != null) {
                                                AsyncImage(
                                                    model = pickedAvatarUri,
                                                    contentDescription = stringResource(R.string.cd_user_avatar),
                                                    contentScale = ContentScale.Crop,
                                                    modifier = Modifier.fillMaxSize()
                                                )
                                            } else {
                                                Icon(
                                                    Icons.Filled.PhotoCamera,
                                                    contentDescription = "Add profile photo",
                                                    tint = MaterialTheme.colorScheme.primary
                                                )
                                            }
                                        }
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text("Profile Photo (Optional)", style = MaterialTheme.typography.titleSmall)
                                            Text(
                                                if (pickedAvatarUri != null) "Photo ready — tap circle to change"
                                                else "Tap circle to pick from gallery",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    }
                                    Spacer(Modifier.height(12.dp))
                                }

                                AuthTextField(
                                    value = fullName,
                                    onValueChange = { fullName = it },
                                    label = stringResource(R.string.auth_full_name_label),
                                    placeholder = "e.g. David Okonkwo",
                                    leadingIcon = Icons.Filled.Person,
                                    testTag = "auth_fullname_input"
                                )
                                Spacer(Modifier.height(10.dp))
                            }
                        }

                        // Phone Number (Primary Credential!)
                        AuthTextField(
                            value = phone,
                            onValueChange = { input -> phone = input.filter { it.isDigit() || it == '+' || it == ' ' } },
                            label = stringResource(R.string.auth_phone_label),
                            placeholder = stringResource(R.string.auth_phone_hint),
                            leadingIcon = Icons.Filled.Phone,
                            keyboardType = KeyboardType.Phone,
                            testTag = "auth_phone_input"
                        )

                        Spacer(Modifier.height(10.dp))

                        // Optional Email on Signup or First Admin Claim
                        AnimatedVisibility(visible = isSignUpMode || isFirstAdminClaim) {
                            Column {
                                AuthTextField(
                                    value = emailOptional,
                                    onValueChange = { emailOptional = it },
                                    label = stringResource(R.string.auth_email_optional_label),
                                    placeholder = "name@university.edu.ng",
                                    leadingIcon = Icons.Outlined.Email,
                                    keyboardType = KeyboardType.Email,
                                    testTag = "auth_email_input"
                                )
                                Spacer(Modifier.height(10.dp))
                            }
                        }

                        // Required Private University Dropdown (Student/Rider & Driver Signup)
                        AnimatedVisibility(visible = isSignUpMode && !isFirstAdminClaim) {
                            Column {
                                Text(
                                    text = stringResource(R.string.auth_university_label),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Spacer(Modifier.height(4.dp))
                                Surface(
                                    color = MaterialTheme.colorScheme.surfaceContainerHigh,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 52.dp)
                                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
                                        .clickable { showUniversityDialog = true }
                                        .testTag("university_dropdown_button")
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 14.dp),
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Icon(
                                            Icons.Filled.School,
                                            contentDescription = null,
                                            tint = MaterialTheme.colorScheme.primary,
                                            modifier = Modifier.size(20.dp)
                                        )
                                        Spacer(Modifier.width(10.dp))
                                        Text(
                                            text = selectedUniversity,
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = MaterialTheme.colorScheme.onSurface,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f)
                                        )
                                        Icon(
                                            Icons.Filled.KeyboardArrowDown,
                                            contentDescription = "Select university",
                                            tint = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                                Spacer(Modifier.height(10.dp))
                            }
                        }

                        // Rider-specific ID Number & Optional ID card upload on signup
                        AnimatedVisibility(visible = isSignUpMode && selectedRole == UserRole.RIDER) {
                            Column {
                                AuthTextField(
                                    value = studentIdNumber,
                                    onValueChange = { studentIdNumber = it },
                                    label = "Matric / Student ID (Optional now)",
                                    placeholder = "e.g. BHU/22/04/05/0012",
                                    leadingIcon = Icons.Filled.Badge,
                                    testTag = "auth_student_id_input"
                                )
                                Spacer(Modifier.height(8.dp))
                                OutlinedButton(
                                    onClick = {
                                        idPicker.launch(
                                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                        )
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp)
                                        .testTag("signup_id_card_button")
                                ) {
                                    Icon(
                                        if (pickedIdUri != null) Icons.Filled.Check else Icons.Filled.Badge,
                                        contentDescription = null,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        if (pickedIdUri != null) "Student ID Photo Attached"
                                        else "Attach Student ID Card (Required to Book)"
                                    )
                                }
                                Spacer(Modifier.height(10.dp))
                            }
                        }

                        // Driver-specific vehicle fields
                        AnimatedVisibility(visible = isSignUpMode && selectedRole == UserRole.DRIVER) {
                            Column {
                                Text(
                                    "Vehicle Type",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                                Spacer(Modifier.height(6.dp))
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    VehicleType.driverVehicles.forEach { vt ->
                                        val selected = vehicleType == vt
                                        Surface(
                                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surfaceContainerHigh,
                                            shape = RoundedCornerShape(12.dp),
                                            modifier = Modifier
                                                .weight(1f)
                                                .heightIn(min = 48.dp)
                                                .border(
                                                    1.dp,
                                                    if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                                                    RoundedCornerShape(12.dp)
                                                )
                                                .clickable { vehicleType = vt }
                                        ) {
                                            Row(
                                                modifier = Modifier.padding(10.dp),
                                                horizontalArrangement = Arrangement.Center,
                                                verticalAlignment = Alignment.CenterVertically
                                            ) {
                                                Icon(
                                                    if (vt == VehicleType.KEKE) Icons.Filled.ElectricRickshaw else Icons.Filled.DirectionsBike,
                                                    contentDescription = null,
                                                    tint = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface,
                                                    modifier = Modifier.size(18.dp)
                                                )
                                                Spacer(Modifier.width(6.dp))
                                                Text(
                                                    vt.shortLabel,
                                                    style = MaterialTheme.typography.labelLarge,
                                                    color = if (selected) MaterialTheme.colorScheme.onPrimary else MaterialTheme.colorScheme.onSurface
                                                )
                                            }
                                        }
                                    }
                                }
                                Spacer(Modifier.height(10.dp))
                                AuthTextField(
                                    value = plateNumber,
                                    onValueChange = { plateNumber = it.uppercase() },
                                    label = "Vehicle Plate Number",
                                    placeholder = "e.g. KRU-402-QR",
                                    leadingIcon = Icons.Filled.Badge,
                                    testTag = "auth_plate_input"
                                )
                                Spacer(Modifier.height(10.dp))
                            }
                        }

                        // Password field
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text(stringResource(R.string.auth_password_label)) },
                            placeholder = { Text(if (isFirstAdminClaim) "Min 8 characters" else "Enter password") },
                            leadingIcon = { Icon(Icons.Filled.Lock, contentDescription = null) },
                            trailingIcon = {
                                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                    Icon(
                                        if (passwordVisible) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                                        contentDescription = "Toggle password visibility"
                                    )
                                }
                            },
                            singleLine = true,
                            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                            shape = RoundedCornerShape(12.dp),
                            colors = authFieldColors(),
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("auth_password_input")
                        )

                        Spacer(Modifier.height(18.dp))

                        Button(
                            onClick = {
                                when {
                                    isFirstAdminClaim -> onClaimSuperAdmin(
                                        fullName,
                                        phone,
                                        emailOptional.ifBlank { null },
                                        password
                                    )
                                    isSignUpMode -> onSignUp(
                                        fullName,
                                        phone,
                                        emailOptional.ifBlank { null },
                                        password,
                                        selectedRole,
                                        selectedUniversity,
                                        studentIdNumber.ifBlank { null },
                                        if (selectedRole == UserRole.DRIVER) vehicleType else null,
                                        if (selectedRole == UserRole.DRIVER) plateNumber else null,
                                        pickedIdUri,
                                        pickedAvatarUri
                                    )
                                    else -> onLogin(phone, password)
                                }
                            },
                            enabled = !isBusy,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = MaterialTheme.colorScheme.primary,
                                contentColor = MaterialTheme.colorScheme.onPrimary
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 52.dp)
                                .testTag("auth_submit_button")
                        ) {
                            if (isBusy) {
                                AnimatedDotsLoader(
                                    color = MaterialTheme.colorScheme.onPrimary,
                                    dotSize = 8.dp
                                )
                            } else {
                                Text(
                                    text = when {
                                        isFirstAdminClaim -> "Create Super Administrator"
                                        isSignUpMode -> "Create ${selectedRole.label} Account"
                                        else -> "Sign In with Phone"
                                    },
                                    style = MaterialTheme.typography.titleMedium
                                )
                            }
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))
                Text(
                    text = "Phone-first campus authentication • Email is optional • Real OpenStreetMap & OSRM routing",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.align(Alignment.CenterHorizontally)
                )
                if (superAdminCount == 0 && !isFirstAdminClaim) {
                    TextButton(
                        onClick = {
                            isSignUpMode = false
                            showInitialAdminSetup = true
                        },
                        modifier = Modifier
                            .align(Alignment.CenterHorizontally)
                            .heightIn(min = 48.dp)
                            .testTag("initial_setup_link")
                    ) {
                        Text(
                            text = "First-run setup",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }
                Spacer(Modifier.height(24.dp))
            }
        }
    }

    if (showUniversityDialog) {
        UniversityPickerDialog(
            selected = selectedUniversity,
            onSelect = {
                selectedUniversity = it
                showUniversityDialog = false
            },
            onDismiss = { showUniversityDialog = false }
        )
    }
}

@Composable
private fun ModeTogglePill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = if (selected) MaterialTheme.colorScheme.onBackground else MaterialTheme.colorScheme.surfaceContainerHigh,
        shape = RoundedCornerShape(10.dp),
        modifier = modifier
            .heightIn(min = 48.dp)
            .clickable(onClick = onClick)
    ) {
        Box(contentAlignment = Alignment.Center, modifier = Modifier.padding(vertical = 10.dp)) {
            Text(
                text = label,
                style = MaterialTheme.typography.labelLarge,
                color = if (selected) MaterialTheme.colorScheme.background else MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun AuthTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    placeholder: String,
    leadingIcon: androidx.compose.ui.graphics.vector.ImageVector,
    keyboardType: KeyboardType = KeyboardType.Text,
    testTag: String
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        placeholder = { Text(placeholder) },
        leadingIcon = { Icon(leadingIcon, contentDescription = null) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = keyboardType),
        shape = RoundedCornerShape(12.dp),
        colors = authFieldColors(),
        modifier = Modifier
            .fillMaxWidth()
            .testTag(testTag)
    )
}

@Composable
private fun authFieldColors() = OutlinedTextFieldDefaults.colors(
    focusedBorderColor = MaterialTheme.colorScheme.primary,
    unfocusedBorderColor = MaterialTheme.colorScheme.outline,
    focusedLeadingIconColor = MaterialTheme.colorScheme.primary,
    focusedLabelColor = MaterialTheme.colorScheme.primary
)

@Composable
fun UniversityPickerDialog(
    selected: String,
    onSelect: (String) -> Unit,
    onDismiss: () -> Unit
) {
    var query by remember { mutableStateOf("") }
    val filtered = remember(query) {
        CampusSeedData.nigerianPrivateUniversities.filter {
            query.isBlank() || it.contains(query, ignoreCase = true)
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MaterialTheme.colorScheme.surfaceContainer,
        title = { Text("Select Private University", style = MaterialTheme.typography.titleLarge) },
        text = {
            Column(modifier = Modifier.fillMaxWidth()) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = { Text("Search Nigerian private universities") },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("university_search_input")
                )
                Spacer(Modifier.height(10.dp))
                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 320.dp)
                ) {
                    items(filtered) { uni ->
                        val isCurrent = uni == selected
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .heightIn(min = 48.dp)
                                .clickable { onSelect(uni) }
                                .padding(horizontal = 8.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                Icons.Filled.School,
                                contentDescription = null,
                                tint = if (isCurrent) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(18.dp)
                            )
                            Spacer(Modifier.width(10.dp))
                            Text(
                                uni,
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = if (isCurrent) FontWeight.Bold else FontWeight.Normal,
                                color = if (isCurrent) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.weight(1f)
                            )
                            if (isCurrent) {
                                Icon(Icons.Filled.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                            }
                        }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text("Close", color = MaterialTheme.colorScheme.onSurface)
            }
        }
    )
}

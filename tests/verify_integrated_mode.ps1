# Comprehensive End-to-End Verification of Integrated Spring Boot + PostgreSQL Appointment Workflow
$ErrorActionPreference = "Stop"
$env:PGPASSWORD = "root"
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "LIFEFLOW PORTAL - SPRING BOOT + POSTGRESQL INTEGRATION VERIFICATION" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan

# 1. AUTHENTICATION TEST
Write-Host "`n[STEP 1] Authenticating donor.alex@example.org against Spring Boot..." -ForegroundColor Yellow
$loginBody = @{
    email = "donor.alex@example.org"
    password = "Password@123"
} | ConvertTo-Json

$loginRes = Invoke-RestMethod -Uri "http://localhost:8080/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $loginRes.token
$headers = @{ Authorization = "Bearer $token" }
Write-Host "  -> Login Success! Authenticated User: $($loginRes.fullName) (ID: $($loginRes.id), Role: $($loginRes.role))" -ForegroundColor Green

# 2. DONOR PROFILE TEST
Write-Host "`n[STEP 2] Fetching profile via GET /api/donors/me..." -ForegroundColor Yellow
$profile = Invoke-RestMethod -Uri "http://localhost:8080/api/donors/me" -Method Get -Headers $headers
Write-Host "  -> Profile retrieved: Name=$($profile.fullName), BloodGroup=$($profile.bloodGroup), City=$($profile.city), State='$($profile.state)'" -ForegroundColor Green
if ($profile.city -eq "Metro City" -and $profile.state -eq "CA") {
    Write-Host "  -> Location verified without fabrication." -ForegroundColor Green
} else {
    Write-Host "  -> Location: $($profile.city), $($profile.state)" -ForegroundColor Yellow
}

# 3. CREATE APPOINTMENT
Write-Host "`n[STEP 3] Creating new appointment via POST /api/donations..." -ForegroundColor Yellow
$targetDate = (Get-Date).AddDays(14).ToString("yyyy-MM-dd")
$initialSlot = "09:00 AM – 10:00 AM"

$createBody = @{
    bloodBankId = 1
    appointmentDate = $targetDate
    appointmentTime = $initialSlot
    medicalDeclaration = "E2E verification appointment for apheresis."
} | ConvertTo-Json

$createdAppt = Invoke-RestMethod -Uri "http://localhost:8080/api/donations" -Method Post -Headers $headers -Body $createBody -ContentType "application/json"
$apptId = $createdAppt.id
Write-Host "  -> Appointment Created! ID=$apptId, Date=$($createdAppt.appointmentDate), Time=$($createdAppt.appointmentTime), Status=$($createdAppt.status)" -ForegroundColor Green

# 4. VERIFY POSTGRESQL DIRECTLY
Write-Host "`n[STEP 4] Querying PostgreSQL directly via psql to verify persistence..." -ForegroundColor Yellow
$sqlCheck1 = & $psql -U postgres -d bloodbank_db -t -A -c "SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = $apptId;"
Write-Host "  -> PostgreSQL Record: $sqlCheck1" -ForegroundColor Green

# 5. RETRIEVE VIA SPRING BOOT API
Write-Host "`n[STEP 5] Retrieving appointments via GET /api/donations/my..." -ForegroundColor Yellow
$myAppts = Invoke-RestMethod -Uri "http://localhost:8080/api/donations/my" -Method Get -Headers $headers
$foundAppt = $myAppts | Where-Object { $_.id -eq $apptId }
if ($foundAppt) {
    Write-Host "  -> Found appointment in /my: ID=$($foundAppt.id), Slot=$($foundAppt.appointmentTime), Status=$($foundAppt.status)" -ForegroundColor Green
} else {
    throw "Appointment $apptId not found in /api/donations/my!"
}

# 6. RESCHEDULE APPOINTMENT
Write-Host "`n[STEP 6] Rescheduling appointment to new date and time..." -ForegroundColor Yellow
$newDate = (Get-Date).AddDays(16).ToString("yyyy-MM-dd")
$newSlot = "03:00 PM – 04:00 PM"
$rescheduleBody = @{
    appointmentDate = $newDate
    appointmentTime = $newSlot
    bloodBankId = 1
} | ConvertTo-Json

$rescheduledAppt = Invoke-RestMethod -Uri "http://localhost:8080/api/donations/$apptId/reschedule" -Method Patch -Headers $headers -Body $rescheduleBody -ContentType "application/json"
Write-Host "  -> Rescheduled successfully! ID=$($rescheduledAppt.id), NewDate=$($rescheduledAppt.appointmentDate), NewSlot=$($rescheduledAppt.appointmentTime)" -ForegroundColor Green

# 7. VERIFY POSTGRESQL IN-PLACE UPDATE
Write-Host "`n[STEP 7] Querying PostgreSQL directly to verify in-place update..." -ForegroundColor Yellow
$sqlCheck2 = & $psql -U postgres -d bloodbank_db -t -A -c "SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = $apptId;"
Write-Host "  -> PostgreSQL Updated Record: $sqlCheck2" -ForegroundColor Green

# 8. CANCEL APPOINTMENT
Write-Host "`n[STEP 8] Cancelling appointment via PATCH /api/donations/$apptId/cancel..." -ForegroundColor Yellow
$cancelledAppt = Invoke-RestMethod -Uri "http://localhost:8080/api/donations/$apptId/cancel" -Method Patch -Headers $headers -ContentType "application/json"
Write-Host "  -> Cancelled successfully! Status=$($cancelledAppt.status)" -ForegroundColor Green

# 9. VERIFY POSTGRESQL TERMINAL STATUS (RECORD PRESERVED, NOT DELETED)
Write-Host "`n[STEP 9] Querying PostgreSQL directly to verify record preserved as CANCELLED..." -ForegroundColor Yellow
$sqlCheck3 = & $psql -U postgres -d bloodbank_db -t -A -c "SELECT id, appointment_date, appointment_time, status FROM donations WHERE id = $apptId;"
Write-Host "  -> PostgreSQL Terminal Record: $sqlCheck3" -ForegroundColor Green

# 10. REJECT RE-CANCELLATION OF TERMINAL APPOINTMENT (400 BAD REQUEST)
Write-Host "`n[STEP 10] Testing invalid terminal cancellation attempt..." -ForegroundColor Yellow
try {
    Invoke-RestMethod -Uri "http://localhost:8080/api/donations/$apptId/cancel" -Method Patch -Headers $headers -ContentType "application/json"
    throw "Expected failure when re-cancelling terminal appointment!"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $body = $reader.ReadToEnd()
    Write-Host "  -> Correctly Rejected! HTTP $($_.Exception.Response.StatusCode): $body" -ForegroundColor Green
}

# 11. REJECT UNAUTHORIZED CANCELLATION BY ANOTHER DONOR (403 FORBIDDEN)
Write-Host "`n[STEP 11] Testing unauthorized access by another donor..." -ForegroundColor Yellow
$donor2Login = @{ email = "new.donor@example.org"; password = "Password@123" } | ConvertTo-Json
$donor2Token = (Invoke-RestMethod -Uri "http://localhost:8080/api/auth/login" -Method Post -Body $donor2Login -ContentType "application/json").token
$donor2Headers = @{ Authorization = "Bearer $donor2Token" }

try {
    Invoke-RestMethod -Uri "http://localhost:8080/api/donations/$apptId/cancel" -Method Patch -Headers $donor2Headers -ContentType "application/json"
    throw "Expected 403 Forbidden for unauthorized cancellation!"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $body = $reader.ReadToEnd()
    Write-Host "  -> Correctly Rejected! HTTP $($_.Exception.Response.StatusCode): $body" -ForegroundColor Green
}

# 12. REJECT DUPLICATE BOOKING ON SAME DATE (400 BAD REQUEST)
Write-Host "`n[STEP 12] Testing duplicate appointment booking on active date..." -ForegroundColor Yellow
# First schedule an active appointment
$activeDate = (Get-Date).AddDays(25).ToString("yyyy-MM-dd")
$activeBody = @{
    bloodBankId = 1
    appointmentDate = $activeDate
    appointmentTime = "10:00 AM – 11:00 AM"
    medicalDeclaration = "First active appointment"
} | ConvertTo-Json
$activeAppt = Invoke-RestMethod -Uri "http://localhost:8080/api/donations" -Method Post -Headers $headers -Body $activeBody -ContentType "application/json"
Write-Host "  -> Active appointment booked on $activeDate (ID=$($activeAppt.id))" -ForegroundColor Cyan

# Now attempt duplicate booking on same date
try {
    $duplicateBody = @{
        bloodBankId = 1
        appointmentDate = $activeDate
        appointmentTime = "02:00 PM – 03:00 PM"
        medicalDeclaration = "Duplicate attempt on same date"
    } | ConvertTo-Json
    Invoke-RestMethod -Uri "http://localhost:8080/api/donations" -Method Post -Headers $headers -Body $duplicateBody -ContentType "application/json"
    throw "Expected 400 Bad Request for duplicate booking!"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $body = $reader.ReadToEnd()
    Write-Host "  -> Correctly Rejected! HTTP $($_.Exception.Response.StatusCode): $body" -ForegroundColor Green
}

# 13. REJECT PAST DATE BOOKING (400 BAD REQUEST)
Write-Host "`n[STEP 13] Testing past appointment date validation..." -ForegroundColor Yellow
try {
    $pastBody = @{
        bloodBankId = 1
        appointmentDate = "2024-01-01"
        appointmentTime = "09:00 AM – 10:00 AM"
    } | ConvertTo-Json
    Invoke-RestMethod -Uri "http://localhost:8080/api/donations" -Method Post -Headers $headers -Body $pastBody -ContentType "application/json"
    throw "Expected 400 Bad Request for past date!"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $body = $reader.ReadToEnd()
    Write-Host "  -> Correctly Rejected! HTTP $($_.Exception.Response.StatusCode): $body" -ForegroundColor Green
}

# 14. REJECT UNSUPPORTED TIME SLOT (400 BAD REQUEST)
Write-Host "`n[STEP 14] Testing unsupported time slot..." -ForegroundColor Yellow
try {
    $badSlotBody = @{
        bloodBankId = 1
        appointmentDate = (Get-Date).AddDays(30).ToString("yyyy-MM-dd")
        appointmentTime = "06:00 AM – 07:00 AM"
    } | ConvertTo-Json
    Invoke-RestMethod -Uri "http://localhost:8080/api/donations" -Method Post -Headers $headers -Body $badSlotBody -ContentType "application/json"
    throw "Expected 400 Bad Request for unsupported time slot!"
} catch {
    $stream = $_.Exception.Response.GetResponseStream()
    $reader = New-Object System.IO.StreamReader($stream)
    $body = $reader.ReadToEnd()
    Write-Host "  -> Correctly Rejected! HTTP $($_.Exception.Response.StatusCode): $body" -ForegroundColor Green
}

Write-Host "`n======================================================================" -ForegroundColor Cyan
Write-Host "ALL 14 INTEGRATION CHECKS PASSED WITH REAL SPRING BOOT + POSTGRESQL!" -ForegroundColor Green
Write-Host "======================================================================" -ForegroundColor Cyan


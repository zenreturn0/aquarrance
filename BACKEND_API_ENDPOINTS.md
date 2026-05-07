# Backend API Endpoints - Task Image Upload Feature

## Required Endpoints for Task Image Upload Feature

### 1. Upload Task Image
**Endpoint:** `POST /api/maintenance/tasks/:taskId/upload-image`

**Description:** Upload a proof photo for a task completion

**Request:**
- Method: POST
- Body: FormData with `image` file and `uploadedBy` field
- Content-Type: multipart/form-data

**Response (Success):**
```json
{
  "ok": true,
  "message": "Image uploaded successfully",
  "image": {
    "id": 1,
    "image_id": 1,
    "task_id": 123,
    "image_filename": "task_123_1234567890.jpg",
    "image_path": "/uploads/task_images/task_123_1234567890.jpg",
    "uploaded_by": 5,
    "uploaded_at": "2026-04-16T10:30:00Z"
  }
}
```

**Response (Error):**
```json
{
  "ok": false,
  "error": "File size exceeds limit or invalid file type"
}
```

---

### 2. Get Task Images
**Endpoint:** `GET /api/maintenance/tasks/:taskId/images`

**Description:** Retrieve all proof photos for a specific task

**Request:**
- Method: GET
- Parameters: taskId in URL

**Response (Success):**
```json
{
  "ok": true,
  "images": [
    {
      "id": 1,
      "image_id": 1,
      "task_id": 123,
      "image_filename": "task_123_1234567890.jpg",
      "image_path": "/uploads/task_images/task_123_1234567890.jpg",
      "uploaded_by": "John Doe",
      "uploaded_at": "2026-04-16T10:30:00Z"
    }
  ]
}
```

---

### 3. Delete Task Image
**Endpoint:** `DELETE /api/maintenance/tasks/:taskId/images/:imageId`

**Description:** Remove a proof photo from a task

**Request:**
- Method: DELETE
- Parameters: taskId and imageId in URL

**Response (Success):**
```json
{
  "ok": true,
  "message": "Image deleted successfully"
}
```

**Response (Error):**
```json
{
  "ok": false,
  "error": "Image not found or unauthorized"
}
```

---

## Database Schema

### New Table: `tasks_images`

```sql
CREATE TABLE tasks_images (
  id INT PRIMARY KEY AUTO_INCREMENT,
  task_id INT NOT NULL,
  image_filename VARCHAR(255) NOT NULL,
  image_path VARCHAR(512) NOT NULL,
  uploaded_by INT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  file_size INT,
  mime_type VARCHAR(100),
  FOREIGN KEY (task_id) REFERENCES maintenance_tasks(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES admins(admin_id)
);
```

---

## Implementation Details

### File Storage
- Store images in `/public/uploads/task_images/` directory
- Filename format: `task_{taskId}_{timestamp}.{extension}`
- Max file size: 5MB
- Allowed formats: JPEG, PNG, GIF, WebP

### Security Considerations
- Verify user has permission to upload (staff/admin only)
- Validate file type before storage
- Sanitize filenames
- Use user ID to track who uploaded each image
- Only allow task owner or admin to delete images

### Frontend Validation
- File type check (image files only)
- File size limit (5MB)
- Visual feedback during upload
- Error handling with user-friendly messages

---

## Implementation Checklist

- [ ] Create `tasks_images` table in database
- [ ] Create `/uploads/task_images/` directory with proper permissions
- [ ] Implement POST endpoint for image upload
- [ ] Implement GET endpoint to retrieve images
- [ ] Implement DELETE endpoint to remove images
- [ ] Add authentication/authorization checks
- [ ] Test file upload with various image formats
- [ ] Test file size limits
- [ ] Verify permission-based access control

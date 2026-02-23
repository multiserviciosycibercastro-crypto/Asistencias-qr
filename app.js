// Base de datos en memoria
let db = {
    groups: [],
    students: [],
    attendance: []
};

let html5QrCode = null;
let isScanning = false;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    updateUI();
    document.getElementById('scanDate').valueAsDate = new Date();
    document.getElementById('filterDate').valueAsDate = new Date();
    document.getElementById('reportEndDate').valueAsDate = new Date();
    
    // Establecer fecha de inicio del mes actual
    let startOfMonth = new Date();
    startOfMonth.setDate(1);
    document.getElementById('reportStartDate').valueAsDate = startOfMonth;
});

// Navegación
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    event.target.classList.add('active');
    
    if (sectionId === 'students') loadGroupSelects();
    if (sectionId === 'scan') {
        loadGroupSelects();
        loadTodayScanList();
    }
    if (sectionId === 'attendance') {
        loadGroupSelects();
        loadAttendance();
    }
    if (sectionId === 'reports') loadGroupSelects();
    if (sectionId === 'dashboard') updateDashboard();
}

// Persistencia con localStorage
function saveData() {
    localStorage.setItem('attendanceDB', JSON.stringify(db));
}

function loadData() {
    const saved = localStorage.getItem('attendanceDB');
    if (saved) {
        db = JSON.parse(saved);
    }
}

// Gestión de Grupos
function addGroup() {
    const name = document.getElementById('groupName').value.trim();
    const section = document.getElementById('groupSection').value.trim();
    
    if (!name) {
        alert('Por favor ingresa el nombre del grupo');
        return;
    }
    
    const group = {
        id: Date.now().toString(),
        name: name,
        section: section,
        createdAt: new Date().toISOString()
    };
    
    db.groups.push(group);
    saveData();
    
    document.getElementById('groupName').value = '';
    document.getElementById('groupSection').value = '';
    
    loadGroups();
    updateUI();
    showStatus('Grupo agregado exitosamente', 'success');
}

function loadGroups() {
    const container = document.getElementById('groupsList');
    if (db.groups.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:20px;">No hay grupos registrados</p>';
        return;
    }
    
    let html = '<table><thead><tr><th>Grupo</th><th>Sección</th><th>Estudiantes</th><th>Acciones</th></tr></thead><tbody>';
    
    db.groups.forEach(group => {
        const studentCount = db.students.filter(s => s.groupId === group.id).length;
        html += `
            <tr>
                <td><strong>${group.name}</strong></td>
                <td>${group.section || '-'}</td>
                <td>${studentCount}</td>
                <td>
                    <button class="btn btn-danger" onclick="deleteGroup('${group.id}')">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function deleteGroup(id) {
    if (!confirm('¿Estás seguro? Se eliminarán todos los estudiantes y asistencias de este grupo')) return;
    
    db.groups = db.groups.filter(g => g.id !== id);
    db.students = db.students.filter(s => s.groupId !== id);
    db.attendance = db.attendance.filter(a => {
        const student = db.students.find(s => s.id === a.studentId);
        return student !== undefined;
    });
    
    saveData();
    loadGroups();
    updateUI();
}

// Gestión de Estudiantes
function addStudent() {
    const groupId = document.getElementById('studentGroup').value;
    const name = document.getElementById('studentName').value.trim();
    const studentId = document.getElementById('studentId').value.trim();
    
    if (!groupId) {
        alert('Por favor selecciona un grupo');
        return;
    }
    if (!name) {
        alert('Por favor ingresa el nombre del estudiante');
        return;
    }
    
    const student = {
        id: Date.now().toString(),
        groupId: groupId,
        name: name,
        studentId: studentId || Date.now().toString(),
        qrCode: generateQRCode(),
        createdAt: new Date().toISOString()
    };
    
    db.students.push(student);
    saveData();
    
    document.getElementById('studentName').value = '';
    document.getElementById('studentId').value = '';
    
    loadStudents();
    updateUI();
    showStatus('Estudiante agregado exitosamente', 'success');
}

function generateQRCode() {
    return 'QR_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function loadStudents() {
    const groupId = document.getElementById('studentGroup').value;
    const container = document.getElementById('studentsList');
    
    if (!groupId) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:20px;">Selecciona un grupo primero</p>';
        return;
    }
    
    const students = db.students.filter(s => s.groupId === groupId);
    const group = db.groups.find(g => g.id === groupId);
    
    if (students.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:20px;">No hay estudiantes en este grupo</p>';
        return;
    }
    
    let html = `<h4>${group.name} ${group.section || ''}</h4><table><thead><tr><th>Nombre</th><th>ID</th><th>Código QR</th><th>Acciones</th></tr></thead><tbody>`;
    
    students.forEach(student => {
        html += `
            <tr>
                <td>${student.name}</td>
                <td>${student.studentId}</td>
                <td><code style="background:#f0f0f0; padding:4px 8px; border-radius:4px;">${student.qrCode}</code></td>
                <td>
                    <button class="btn btn-primary" onclick="printQR('${student.id}')">🖨️ QR</button>
                    <button class="btn btn-danger" onclick="deleteStudent('${student.id}')">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function deleteStudent(id) {
    if (!confirm('¿Estás seguro de eliminar este estudiante?')) return;
    
    db.students = db.students.filter(s => s.id !== id);
    db.attendance = db.attendance.filter(a => a.studentId !== id);
    
    saveData();
    loadStudents();
    updateUI();
}

function printQR(studentId) {
    const student = db.students.find(s => s.id === studentId);
    if (!student) return;
    
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>QR - ${student.name}</title>
            <style>
                body { 
                    display: flex; 
                    justify-content: center; 
                    align-items: center; 
                    height: 100vh; 
                    margin: 0;
                    font-family: Arial, sans-serif;
                }
                .card {
                    text-align: center;
                    padding: 40px;
                    border: 3px solid #333;
                    border-radius: 15px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                }
                .qr-code {
                    background: white;
                    padding: 20px;
                    border-radius: 10px;
                    margin: 20px 0;
                }
                .qr-text {
                    font-family: monospace;
                    font-size: 14px;
                    color: #333;
                    word-break: break-all;
                }
                .name {
                    font-size: 24px;
                    font-weight: bold;
                    margin-bottom: 10px;
                }
                .group {
                    font-size: 18px;
                    opacity: 0.9;
                }
            </style>
        </head>
        <body>
            <div class="card">
                <div class="name">${student.name}</div>
                <div class="group">${getGroupName(student.groupId)}</div>
                <div class="qr-code">
                    <div class="qr-text">${student.qrCode}</div>
                    <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
                        <rect width="200" height="200" fill="white"/>
                        ${generateQRPattern(student.qrCode)}
                    </svg>
                </div>
                <div style="font-size: 12px; margin-top: 10px;">Escanea para registrar asistencia</div>
            </div>
            <script>window.onload = function() { window.print(); }</script>
        </body>
        </html>
    `);
    printWindow.document.close();
}

function generateQRPattern(text) {
    // Genera un patrón visual simple tipo QR (representación visual)
    let pattern = '';
    const size = 25;
    const cellSize = 6;
    
    // Usar el texto para generar un patrón pseudoaleatorio pero consistente
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
        hash = ((hash << 5) - hash) + text.charCodeAt(i);
        hash = hash & hash;
    }
    
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if ((hash >> (x % 32)) & 1) {
                pattern += `<rect x="${x * cellSize + 25}" y="${y * cellSize + 25}" width="${cellSize}" height="${cellSize}" fill="black"/>`;
            }
            hash = ((hash * 9301 + 49297) % 233280);
        }
    }
    
    // Agregar posicionadores de esquina estilo QR
    const corners = [[0,0], [size-7,0], [0,size-7]];
    corners.forEach(([cx, cy]) => {
        pattern += `<rect x="${cx * cellSize + 25}" y="${cy * cellSize + 25}" width="${42}" height="${42}" fill="none" stroke="black" stroke-width="2"/>`;
        pattern += `<rect x="${(cx+1) * cellSize + 25}" y="${(cy+1) * cellSize + 25}" width="${30}" height="${30}" fill="black"/>`;
        pattern += `<rect x="${(cx+2) * cellSize + 25}" y="${(cy+2) * cellSize + 25}" width="${18}" height="${18}" fill="white"/>`;
        pattern += `<rect x="${(cx+3) * cellSize + 25}" y="${(cy+3) * cellSize + 25}" width="${6}" height="${6}" fill="black"/>`;
    });
    
    return pattern;
}

// Escáner QR
function startScanner() {
    const groupId = document.getElementById('scanGroup').value;
    if (!groupId) {
        showStatus('Por favor selecciona un grupo primero', 'error');
        return;
    }
    
    const config = { fps: 10, qrbox: { width: 250, height: 250 } };
    html5QrCode = new Html5Qrcode("reader");
    
    html5QrCode.start(
        { facingMode: "environment" },
        config,
        onScanSuccess,
        onScanFailure
    ).then(() => {
        isScanning = true;
        document.getElementById('startBtn').classList.add('hidden');
        document.getElementById('stopBtn').classList.remove('hidden');
        showStatus('Cámara iniciada. Escanea un código QR', 'info');
    }).catch(err => {
        showStatus('Error al iniciar cámara: ' + err, 'error');
    });
}

function stopScanner() {
    if (html5QrCode && isScanning) {
        html5QrCode.stop().then(() => {
            isScanning = false;
            document.getElementById('startBtn').classList.remove('hidden');
            document.getElementById('stopBtn').classList.add('hidden');
            showStatus('Cámara detenida', 'info');
        });
    }
}

function onScanSuccess(decodedText, decodedResult) {
    const groupId = document.getElementById('scanGroup').value;
    const date = document.getElementById('scanDate').value;
    
    // Buscar estudiante por código QR
    const student = db.students.find(s => s.qrCode === decodedText && s.groupId === groupId);
    
    if (!student) {
        showStatus('⚠️ Código QR no válido para este grupo', 'error');
        return;
    }
    
    // Verificar si ya se registró asistencia hoy
    const existing = db.attendance.find(a => 
        a.studentId === student.id && 
        a.date === date
    );
    
    if (existing) {
        showStatus(`✓ ${student.name} ya tiene asistencia registrada hoy`, 'info');
        playBeep();
        return;
    }
    
    // Registrar asistencia
    const attendance = {
        id: Date.now().toString(),
        studentId: student.id,
        groupId: groupId,
        date: date,
        time: new Date().toLocaleTimeString(),
        timestamp: new Date().toISOString()
    };
    
    db.attendance.push(attendance);
    saveData();
    
    showStatus(`✅ Asistencia registrada: ${student.name} - ${new Date().toLocaleTimeString()}`, 'success');
    playBeep();
    loadTodayScanList();
    
    // Vibrar si está disponible
    if (navigator.vibrate) {
        navigator.vibrate(200);
    }
}

function onScanFailure(error) {
    // No mostrar errores de escaneo constantes
}

function playBeep() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function loadTodayScanList() {
    const groupId = document.getElementById('scanGroup').value;
    const date = document.getElementById('scanDate').value;
    const container = document.getElementById('todayScanList');
    
    if (!groupId) {
        container.innerHTML = '<p>Selecciona un grupo</p>';
        return;
    }
    
    const todayAttendance = db.attendance.filter(a => 
        a.groupId === groupId && 
        a.date === date
    ).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (todayAttendance.length === 0) {
        container.innerHTML = '<p style="color:#666; text-align:center;">No hay asistencias registradas hoy</p>';
        return;
    }
    
    let html = '';
    todayAttendance.forEach(record => {
        const student = db.students.find(s => s.id === record.studentId);
        if (student) {
            html += `
                <div class="attendance-item">
                    <div>
                        <strong>${student.name}</strong>
                        <div style="font-size:12px; color:#666;">${record.time}</div>
                    </div>
                    <span class="present">✓ Presente</span>
                </div>
            `;
        }
    });
    
    container.innerHTML = html;
}

// Asistencias
function loadAttendance() {
    const groupId = document.getElementById('filterGroup').value;
    const date = document.getElementById('filterDate').value;
    const container = document.getElementById('attendanceList');
    
    let filtered = db.attendance;
    if (groupId) filtered = filtered.filter(a => a.groupId === groupId);
    if (date) filtered = filtered.filter(a => a.date === date);
    
    filtered = filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    if (filtered.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#666; padding:20px;">No hay registros</p>';
        return;
    }
    
    let html = '<table><thead><tr><th>Fecha</th><th>Estudiante</th><th>Grupo</th><th>Hora</th><th>Acciones</th></tr></thead><tbody>';
    
    filtered.forEach(record => {
        const student = db.students.find(s => s.id === record.studentId);
        const group = db.groups.find(g => g.id === record.groupId);
        
        html += `
            <tr>
                <td>${record.date}</td>
                <td>${student ? student.name : 'Desconocido'}</td>
                <td>${group ? group.name : 'Desconocido'}</td>
                <td>${record.time}</td>
                <td>
                    <button class="btn btn-danger" onclick="deleteAttendance('${record.id}')">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function deleteAttendance(id) {
    if (!confirm('¿Eliminar este registro de asistencia?')) return;
    db.attendance = db.attendance.filter(a => a.id !== id);
    saveData();
    loadAttendance();
    updateUI();
}

// Reportes
function generateExcel() {
    const groupId = document.getElementById('reportGroup').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    if (!groupId) {
        alert('Por favor selecciona un grupo');
        return;
    }
    
    const group = db.groups.find(g => g.id === groupId);
    const students = db.students.filter(s => s.groupId === groupId);
    
    // Obtener fechas únicas en el rango
    let dates = [...new Set(db.attendance
        .filter(a => a.groupId === groupId)
        .map(a => a.date))]
        .filter(d => {
            if (startDate && d < startDate) return false;
            if (endDate && d > endDate) return false;
            return true;
        })
        .sort();
    
    if (dates.length === 0) {
        alert('No hay datos de asistencia para el período seleccionado');
        return;
    }
    
    // Crear datos para Excel
    let data = [];
    
    // Encabezados
    let headers = ['Estudiante', 'ID'];
    dates.forEach(date => {
        headers.push(formatDate(date));
    });
    headers.push('Total Asistencias', 'Total Clases', '% Asistencia');
    
    data.push(headers);
    
    // Datos por estudiante
    students.forEach(student => {
        let row = [student.name, student.studentId];
        let presentCount = 0;
        
        dates.forEach(date => {
            const attended = db.attendance.some(a => 
                a.studentId === student.id && 
                a.date === date
            );
            row.push(attended ? 'P' : 'A');
            if (attended) presentCount++;
        });
        
        row.push(presentCount, dates.length, ((presentCount / dates.length) * 100).toFixed(1) + '%');
        data.push(row);
    });
    
    // Crear libro de Excel
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(data);
    
    // Estilos básicos
    ws['!cols'] = [{wch: 30}, {wch: 15}, ...dates.map(() => ({wch: 12})), {wch: 15}, {wch: 12}, {wch: 12}];
    
    XLSX.utils.book_append_sheet(wb, ws, 'Asistencias');
    
    // Agregar resumen
    let summaryData = [
        ['Resumen de Asistencia'],
        ['Grupo:', group.name],
        ['Sección:', group.section || '-'],
        ['Período:', `${startDate || 'Inicio'} al ${endDate || 'Fin'}`],
        ['Total Estudiantes:', students.length],
        ['Total Días:', dates.length],
        [''],
        ['Estadísticas por Día:'],
        ['Fecha', 'Presentes', 'Ausentes', '% Asistencia']
    ];
    
    dates.forEach(date => {
        const present = db.attendance.filter(a => a.date === date && a.groupId === groupId).length;
        const absent = students.length - present;
        const percentage = ((present / students.length) * 100).toFixed(1);
        summaryData.push([formatDate(date), present, absent, percentage + '%']);
    });
    
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumen');
    
    // Descargar
    const fileName = `Asistencia_${group.name}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
    
    showStatus('✅ Excel generado exitosamente', 'success');
}

function generateDetailedReport() {
    const groupId = document.getElementById('reportGroup').value;
    if (!groupId) {
        alert('Por favor selecciona un grupo');
        return;
    }
    
    const group = db.groups.find(g => g.id === groupId);
    const students = db.students.filter(s => s.groupId === groupId);
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;
    
    let attendance = db.attendance.filter(a => a.groupId === groupId);
    if (startDate) attendance = attendance.filter(a => a.date >= startDate);
    if (endDate) attendance = attendance.filter(a => a.date <= endDate);
    
    let html = `
        <div style="background:#f8f9fa; padding:20px; border-radius:10px; margin-top:20px;">
            <h3>Reporte Detallado: ${group.name} ${group.section || ''}</h3>
            <p><strong>Período:</strong> ${startDate || 'Inicio'} al ${endDate || 'Hoy'}</p>
            <p><strong>Total Estudiantes:</strong> ${students.length}</p>
            <p><strong>Total Registros:</strong> ${attendance.length}</p>
            <hr>
            <h4>Lista de Estudiantes y sus Asistencias</h4>
            <table style="width:100%; margin-top:10px;">
                <thead>
                    <tr style="background:#667eea; color:white;">
                        <th style="padding:10px;">Estudiante</th>
                        <th style="padding:10px;">ID</th>
                        <th style="padding:10px;">Días Presente</th>
                        <th style="padding:10px;">% Asistencia</th>
                    </tr>
                </thead>
                <tbody>
    `;
    
    const uniqueDates = [...new Set(attendance.map(a => a.date))];
    
    students.forEach(student => {
        const studentAttendance = attendance.filter(a => a.studentId === student.id);
        const percentage = uniqueDates.length > 0 ? 
            ((studentAttendance.length / uniqueDates.length) * 100).toFixed(1) : 0;
        
        html += `
            <tr style="border-bottom:1px solid #ddd;">
                <td style="padding:8px;">${student.name}</td>
                <td style="padding:8px;">${student.studentId}</td>
                <td style="padding:8px; text-align:center;">${studentAttendance.length}</td>
                <td style="padding:8px; text-align:center;">${percentage}%</td>
            </tr>
        `;
    });
    
    html += `
                </tbody>
            </table>
            <div style="margin-top:20px; text-align:center;">
                <button class="btn btn-primary" onclick="window.print()">🖨️ Imprimir Reporte</button>
            </div>
        </div>
    `;
    
    document.getElementById('reportPreview').innerHTML = html;
}

// Utilidades
function loadGroupSelects() {
    const selects = ['studentGroup', 'scanGroup', 'filterGroup', 'reportGroup'];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        const currentValue = select.value;
        select.innerHTML = selectId === 'filterGroup' ? '<option value="">Todos los grupos</option>' : '';
        
        db.groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = `${group.name} ${group.section ? '(' + group.section + ')' : ''}`;
            select.appendChild(option);
        });
        
        if (currentValue) select.value = currentValue;
    });
}

function getGroupName(groupId) {
    const group = db.groups.find(g => g.id === groupId);
    return group ? `${group.name} ${group.section || ''}` : 'Desconocido';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
}

function showStatus(message, type) {
    const status = document.getElementById('scanStatus');
    status.textContent = message;
    status.className = `status-message status-${type}`;
    status.style.display = 'block';
    
    setTimeout(() => {
        status.style.display = 'none';
    }, 3000);
}

function updateUI() {
    loadGroups();
    updateDashboard();
}

function updateDashboard() {
    document.getElementById('totalGroups').textContent = db.groups.length;
    document.getElementById('totalStudents').textContent = db.students.length;
    
    const today = new Date().toISOString().split('T')[0];
    const todayCount = db.attendance.filter(a => a.date === today).length;
    document.getElementById('todayAttendance').textContent = todayCount;
    
    // Resumen por grupo hoy
    let summaryHtml = '<div style="display:grid; gap:10px;">';
    db.groups.forEach(group => {
        const count = db.attendance.filter(a => 
            a.date === today && 
            a.groupId === group.id
        ).length;
        const totalStudents = db.students.filter(s => s.groupId === group.id).length;
        
        summaryHtml += `
            <div style="background:#f0f0f0; padding:15px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong>${group.name}</strong> ${group.section || ''}
                    <div style="font-size:12px; color:#666;">${totalStudents} estudiantes</div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:24px; font-weight:bold; color:${count > 0 ? '#28a745' : '#666'};">${count}</div>
                    <div style="font-size:12px; color:#666;">asistencias hoy</div>
                </div>
            </div>
        `;
    });
    summaryHtml += '</div>';
    
    document.getElementById('todaySummary').innerHTML = summaryHtml;
}

// Exportar datos (backup)
function exportData() {
    const dataStr = JSON.stringify(db, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_asistencia_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
}

// Importar datos (restore)
function importData(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            db = JSON.parse(e.target.result);
            saveData();
            updateUI();
            alert('Datos restaurados exitosamente');
        } catch (err) {
            alert('Error al importar datos');
        }
    };
    reader.readAsText(file);
}
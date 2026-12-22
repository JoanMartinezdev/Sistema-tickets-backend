const pool = require('../config/db');

const getTickets = async (req, res) => {
  try {
    const { estado, prioridad, departamento } = req.query;
    const condiciones = [];
    const valores = [];

    if (estado) {
      valores.push(estado);
      condiciones.push(`estado = $${valores.length}`);
    }

    if (prioridad) {
      valores.push(prioridad);
      condiciones.push(`prioridad = $${valores.length}`);
    }

    if (departamento) {
      valores.push(departamento);
      condiciones.push(`departamento = $${valores.length}`);
    }

    let query = 'SELECT * FROM tickets';
    if (condiciones.length > 0) {
      query += ' WHERE ' + condiciones.join(' AND ');
    }
    query += ' ORDER BY id DESC';

    const result = await pool.query(query, valores);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getTicketById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM tickets WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const createTicket = async (req, res) => {
  try {
    const {
      folio,
      departamento,
      solicitante,
      extension,
      edificio,
      categoria,
      equipo_afectado,
      area,
      descripcion,
      estado,
      prioridad,
      asignado_a,
      solucion,
    } = req.body || {};

    if (!departamento || !solicitante || !extension || !edificio || !area || !descripcion) {
      return res.status(400).json({
        error: 'departamento, solicitante, extension, edificio, area y descripcion son obligatorios',
      });
    }

    const insertResult = await pool.query(
      `INSERT INTO tickets (
        folio, departamento, solicitante, extension, edificio,
        categoria, equipo_afectado, area, descripcion,
        estado, prioridad, asignado_a, solucion
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *`,
      [
        folio || null,
        departamento,
        solicitante,
        extension,
        edificio,
        categoria || null,
        equipo_afectado || null,
        area,
        descripcion,
        estado || 'abierto',
        prioridad || 'media',
        asignado_a || null,
        solucion || null,
      ]
    );

    let ticket = insertResult.rows[0];

    if (!ticket.folio) {
      const year = new Date().getFullYear();
      const folioAuto = `DGERI-${year}-${String(ticket.id).padStart(4, '0')}`;
      const updateResult = await pool.query(
        'UPDATE tickets SET folio = $1 WHERE id = $2 RETURNING *',
        [folioAuto, ticket.id]
      );
      ticket = updateResult.rows[0];
    }

    res.status(201).json(ticket);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      folio,
      departamento,
      solicitante,
      extension,
      edificio,
      categoria,
      equipo_afectado,
      area,
      descripcion,
      estado,
      prioridad,
      asignado_a,
      solucion,
    } = req.body || {};

    const cerradoEn = estado === 'resuelto' || estado === 'cerrado' ? new Date() : null;

    const result = await pool.query(
      `UPDATE tickets SET
        folio = COALESCE($1, folio),
        departamento = COALESCE($2, departamento),
        solicitante = COALESCE($3, solicitante),
        extension = COALESCE($4, extension),
        edificio = COALESCE($5, edificio),
        categoria = COALESCE($6, categoria),
        equipo_afectado = COALESCE($7, equipo_afectado),
        area = COALESCE($8, area),
        descripcion = COALESCE($9, descripcion),
        estado = COALESCE($10, estado),
        prioridad = COALESCE($11, prioridad),
        asignado_a = COALESCE($12, asignado_a),
        solucion = COALESCE($13, solucion),
        actualizado_en = CURRENT_TIMESTAMP,
        cerrado_en = COALESCE($14, cerrado_en)
      WHERE id = $15
      RETURNING *`,
      [
        folio,
        departamento,
        solicitante,
        extension,
        edificio,
        categoria,
        equipo_afectado,
        area,
        descripcion,
        estado,
        prioridad,
        asignado_a,
        solucion,
        cerradoEn,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM tickets WHERE id = $1 RETURNING id',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket no encontrado' });
    }
    res.json({ ok: true, id: result.rows[0].id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
};
import Swal from 'sweetalert2';

// All alerts use these helpers so they match the theme (styles are in globals.css, "hs-" classes).
const Toast = Swal.mixin({
  toast: true, position: 'top-end', showConfirmButton: false, timer: 2400, timerProgressBar: true,
  customClass: { popup: 'hs-toast', timerProgressBar: 'hs-bar' },
});
export const toast = (title, icon = 'success') => Toast.fire({ icon, title });

const ask = (options, danger) =>
  Swal.fire({
    showCancelButton: true, reverseButtons: true, buttonsStyling: false, focusCancel: true,
    customClass: { popup: 'hs-popup', confirmButton: `hs-btn ${danger ? 'hs-danger' : 'hs-confirm'}`, cancelButton: 'hs-btn hs-cancel' },
    ...options,
  }).then((r) => r.isConfirmed);

export const confirmDelete = (text) =>
  ask({ title: 'Delete this entry?', text, icon: 'warning', confirmButtonText: 'Yes, delete', cancelButtonText: 'Keep it' }, true);

export const confirmAction = (title, text, confirmButtonText = 'Yes, continue') =>
  ask({ title, text, icon: 'question', confirmButtonText, cancelButtonText: 'Cancel' }, false);
